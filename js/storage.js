// =========================================================
// MOTOR DE ALMACENAMIENTO HÍBRIDO
// - LocalStorage: velocidad instantánea y modo offline en el gym
// - Firebase Firestore: sincronización automática PC <-> Celular
// - IndexedDB: almacenamiento de GIFs subidos desde el celular
// - Export / Import JSON: backup manual de seguridad
// =========================================================

import { getDefaultRoutine } from "./data/defaultRoutine.js";
import { db, doc, getDoc, setDoc, isFirebaseConfigured } from "./firebaseConfig.js";

const KEYS = {
  ROUTINE: "gymtrack_routine_v1",
  LOGS: "gymtrack_logs_v1",
  THEME: "gymtrack_theme_v1",
  META: "gymtrack_meta_v1"
};

const IDB_NAME = "gymtrack_media_db";
const IDB_STORE = "gifs";
const IDB_VERSION = 1;

let currentUser = null;
let syncStatus = "offline"; // "offline" | "syncing" | "online"
const syncListeners = new Set();
const objectUrlCache = new Map();

// =========================================================
// UTILIDADES DE FECHA LOCAL (EVITA BUGS DE ZONA HORARIA UTC)
// =========================================================

export function formatDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTodayDateKey() {
  return formatDateKey(new Date());
}

export function getTodayDayId() {
  // 0=Domingo, 1=Lunes ... 6=Sábado
  return new Date().getDay();
}

// =========================================================
// ESTADO DE SINCRONIZACIÓN
// =========================================================

function emitSyncStatus(nextStatus) {
  syncStatus = nextStatus;
  syncListeners.forEach((cb) => {
    try {
      cb(syncStatus, currentUser);
    } catch (e) {
      console.error(e);
    }
  });
}

export function onSyncStatusChange(callback) {
  syncListeners.add(callback);
  callback(syncStatus, currentUser);
  return () => syncListeners.delete(callback);
}

export function getSyncStatus() {
  return syncStatus;
}

export function getCurrentUser() {
  return currentUser;
}

function getMeta() {
  try {
    const raw = localStorage.getItem(KEYS.META);
    return raw ? JSON.parse(raw) : { routineUpdatedAt: 0, logsUpdatedAt: 0 };
  } catch {
    return { routineUpdatedAt: 0, logsUpdatedAt: 0 };
  }
}

function saveMeta(partial) {
  const next = { ...getMeta(), ...partial };
  localStorage.setItem(KEYS.META, JSON.stringify(next));
  return next;
}

// =========================================================
// TEMA (MODO OSCURO / CLARO)
// =========================================================

export function getTheme() {
  return localStorage.getItem(KEYS.THEME) || "dark";
}

export function saveTheme(theme) {
  localStorage.setItem(KEYS.THEME, theme);
}

// =========================================================
// RUTINAS (LOCAL + FIRESTORE)
// =========================================================

export function getRoutine() {
  try {
    const raw = localStorage.getItem(KEYS.ROUTINE);
    if (!raw) {
      const def = getDefaultRoutine();
      localStorage.setItem(KEYS.ROUTINE, JSON.stringify(def));
      return def;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.days) {
      return getDefaultRoutine();
    }
    return parsed;
  } catch {
    return getDefaultRoutine();
  }
}

export async function saveRoutine(routine) {
  const now = Date.now();
  localStorage.setItem(KEYS.ROUTINE, JSON.stringify(routine));
  saveMeta({ routineUpdatedAt: now });
  await pushRoutineToCloud(routine, now);
  return routine;
}

export async function resetRoutineToDefault() {
  const def = getDefaultRoutine();
  await saveRoutine(def);
  return def;
}

// =========================================================
// HISTORIAL DIARIO POR FECHA EXACTA (YYYY-MM-DD)
// =========================================================

export function getAllLogs() {
  try {
    const raw = localStorage.getItem(KEYS.LOGS);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

async function persistAllLogs(logs) {
  const now = Date.now();
  localStorage.setItem(KEYS.LOGS, JSON.stringify(logs));
  saveMeta({ logsUpdatedAt: now });
  await pushLogsToCloud(logs, now);
  return logs;
}

export function getLogForDate(dateKey) {
  const logs = getAllLogs();
  return logs[dateKey] || null;
}

function ensureDateLog(logs, dateKey, dayId) {
  const routine = getRoutine();
  const dayData = routine.days[dayId];
  if (!logs[dateKey]) {
    logs[dateKey] = {
      date: dateKey,
      dayId,
      dayTitle: dayData ? dayData.title : "Entrenamiento libre",
      dayName: dayData ? dayData.dayName : "",
      warmupDone: false,
      cooldownDone: false,
      energy: null,
      exercises: {}
    };
  } else if (dayId && !logs[dateKey].dayId) {
    logs[dateKey].dayId = dayId;
    if (dayData) {
      logs[dateKey].dayTitle = dayData.title;
      logs[dateKey].dayName = dayData.dayName;
    }
  }
  return logs[dateKey];
}

export async function saveExerciseLog(dateKey, dayId, exercise, entry) {
  const logs = getAllLogs();
  const dayLog = ensureDateLog(logs, dateKey, dayId);

  // Si cambió de día de rutina en la misma fecha, actualizamos el encabezado del log
  const routine = getRoutine();
  if (routine.days[dayId]) {
    dayLog.dayId = dayId;
    dayLog.dayTitle = routine.days[dayId].title;
    dayLog.dayName = routine.days[dayId].dayName;
  }

  dayLog.exercises[exercise.id] = {
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    muscle: exercise.muscle || "",
    completed: true,
    weight: entry.noWeight ? null : entry.weight,
    noWeight: Boolean(entry.noWeight),
    setsRepsDone: entry.setsRepsDone || exercise.setsReps || "",
    notes: (entry.notes || "").trim(),
    timestamp: new Date().toISOString()
  };

  await persistAllLogs(logs);
  return dayLog;
}

export async function removeExerciseLog(dateKey, exerciseId) {
  const logs = getAllLogs();
  if (!logs[dateKey] || !logs[dateKey].exercises) return null;
  delete logs[dateKey].exercises[exerciseId];
  await persistAllLogs(logs);
  return logs[dateKey];
}

export async function setDayBlockDone(dateKey, dayId, blockKey, done) {
  const logs = getAllLogs();
  const dayLog = ensureDateLog(logs, dateKey, dayId);
  if (blockKey === "warmup") dayLog.warmupDone = Boolean(done);
  if (blockKey === "cooldown") dayLog.cooldownDone = Boolean(done);
  await persistAllLogs(logs);
  return dayLog;
}

export async function setDayEnergy(dateKey, dayId, energyValue) {
  const logs = getAllLogs();
  const dayLog = ensureDateLog(logs, dateKey, dayId);
  dayLog.energy = dayLog.energy === energyValue ? null : energyValue;
  await persistAllLogs(logs);
  return dayLog;
}

/**
 * Busca el último registro guardado de un ejercicio en fechas anteriores
 * para mostrar "Último: X kg" y facilitar la sobrecarga progresiva.
 */
export function getLastExerciseRecord(exerciseId, excludeDateKey = null) {
  const logs = getAllLogs();
  const sortedDates = Object.keys(logs).sort((a, b) => (a < b ? 1 : -1));

  for (const dateKey of sortedDates) {
    if (excludeDateKey && dateKey === excludeDateKey) continue;
    const entry = logs[dateKey]?.exercises?.[exerciseId];
    if (entry && entry.completed) {
      return {
        date: dateKey,
        ...entry
      };
    }
  }
  return null;
}

// =========================================================
// SINCRONIZACIÓN CON FIREBASE FIRESTORE
// =========================================================

async function pushRoutineToCloud(routine, updatedAt) {
  if (!currentUser || !db || !isFirebaseConfigured()) return;
  try {
    emitSyncStatus("syncing");
    const ref = doc(db, "users", currentUser.uid, "gymtrack", "routine");
    await setDoc(ref, { data: routine, updatedAt }, { merge: true });
    emitSyncStatus("online");
  } catch (err) {
    console.error("Error subiendo rutina a Firebase:", err);
    emitSyncStatus("offline");
  }
}

async function pushLogsToCloud(logs, updatedAt) {
  if (!currentUser || !db || !isFirebaseConfigured()) return;
  try {
    emitSyncStatus("syncing");
    const ref = doc(db, "users", currentUser.uid, "gymtrack", "logs");
    await setDoc(ref, { data: logs, updatedAt }, { merge: true });
    emitSyncStatus("online");
  } catch (err) {
    console.error("Error subiendo historial a Firebase:", err);
    emitSyncStatus("offline");
  }
}

/**
 * Fusiona inteligentemente logs locales y de la nube por fecha
 * para evitar perder entrenamientos hechos sin señal en el gym.
 */
function mergeLogs(localLogs, cloudLogs) {
  const merged = { ...cloudLogs };

  for (const [dateKey, localDay] of Object.entries(localLogs || {})) {
    const cloudDay = merged[dateKey];
    if (!cloudDay) {
      merged[dateKey] = localDay;
      continue;
    }

    const mergedExercises = { ...(cloudDay.exercises || {}) };
    for (const [exId, localEx] of Object.entries(localDay.exercises || {})) {
      const cloudEx = mergedExercises[exId];
      if (!cloudEx) {
        mergedExercises[exId] = localEx;
      } else {
        const localTime = Date.parse(localEx.timestamp || 0);
        const cloudTime = Date.parse(cloudEx.timestamp || 0);
        mergedExercises[exId] = localTime >= cloudTime ? localEx : cloudEx;
      }
    }

    merged[dateKey] = {
      ...cloudDay,
      ...localDay,
      warmupDone: Boolean(cloudDay.warmupDone || localDay.warmupDone),
      cooldownDone: Boolean(cloudDay.cooldownDone || localDay.cooldownDone),
      energy: localDay.energy ?? cloudDay.energy ?? null,
      exercises: mergedExercises
    };
  }

  return merged;
}

export async function setSyncUser(user) {
  currentUser = user || null;
  if (!currentUser || !db || !isFirebaseConfigured()) {
    emitSyncStatus("offline");
    return false;
  }
  return await syncWithCloud();
}

export async function syncWithCloud() {
  if (!currentUser || !db || !isFirebaseConfigured()) {
    emitSyncStatus("offline");
    return false;
  }

  try {
    emitSyncStatus("syncing");
    const meta = getMeta();

    const routineRef = doc(db, "users", currentUser.uid, "gymtrack", "routine");
    const logsRef = doc(db, "users", currentUser.uid, "gymtrack", "logs");

    const [routineSnap, logsSnap] = await Promise.all([
      getDoc(routineRef),
      getDoc(logsRef)
    ]);

    // 1) Sincronizar Rutina
    const localRoutine = getRoutine();
    if (routineSnap.exists() && routineSnap.data()?.data) {
      const cloudRoutine = routineSnap.data().data;
      const cloudUpdatedAt = routineSnap.data().updatedAt || 0;

      if (cloudUpdatedAt >= (meta.routineUpdatedAt || 0)) {
        localStorage.setItem(KEYS.ROUTINE, JSON.stringify(cloudRoutine));
        saveMeta({ routineUpdatedAt: cloudUpdatedAt });
      } else {
        await setDoc(
          routineRef,
          { data: localRoutine, updatedAt: meta.routineUpdatedAt || Date.now() },
          { merge: true }
        );
      }
    } else {
      const now = meta.routineUpdatedAt || Date.now();
      await setDoc(routineRef, { data: localRoutine, updatedAt: now }, { merge: true });
      saveMeta({ routineUpdatedAt: now });
    }

    // 2) Sincronizar Logs (merge sin pérdida)
    const localLogs = getAllLogs();
    const cloudLogs = logsSnap.exists() ? logsSnap.data()?.data || {} : {};
    const mergedLogs = mergeLogs(localLogs, cloudLogs);
    const nowLogs = Math.max(
      Date.now(),
      meta.logsUpdatedAt || 0,
      logsSnap.exists() ? logsSnap.data()?.updatedAt || 0 : 0
    );

    localStorage.setItem(KEYS.LOGS, JSON.stringify(mergedLogs));
    saveMeta({ logsUpdatedAt: nowLogs });
    await setDoc(logsRef, { data: mergedLogs, updatedAt: nowLogs }, { merge: true });

    emitSyncStatus("online");
    return true;
  } catch (err) {
    console.error("Error al sincronizar con Firestore:", err);
    emitSyncStatus("offline");
    return false;
  }
}

// =========================================================
// INDEXEDDB PARA GIFs SUBIDOS DESDE EL CELULAR
// =========================================================

function openMediaDB() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("Este navegador no soporta IndexedDB."));
      return;
    }
    const request = indexedDB.open(IDB_NAME, IDB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(IDB_STORE)) {
        database.createObjectStore(IDB_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveCustomGif(file) {
  if (!file) throw new Error("No se seleccionó ningún archivo.");
  const maxBytes = 12 * 1024 * 1024; // 12 MB
  if (file.size > maxBytes) {
    throw new Error("El archivo supera el límite de 12 MB.");
  }

  const id = `gif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const database = await openMediaDB();

  await new Promise((resolve, reject) => {
    const tx = database.transaction(IDB_STORE, "readwrite");
    const store = tx.objectStore(IDB_STORE);
    store.put({
      id,
      name: file.name,
      type: file.type,
      blob: file,
      createdAt: Date.now()
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return `idb://${id}`;
}

export async function resolveMediaUrl(url) {
  if (!url) return "";
  if (!url.startsWith("idb://")) return url;

  if (objectUrlCache.has(url)) {
    return objectUrlCache.get(url);
  }

  const id = url.replace("idb://", "");
  try {
    const database = await openMediaDB();
    const record = await new Promise((resolve, reject) => {
      const tx = database.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });

    if (!record || !record.blob) return "";
    const objectUrl = URL.createObjectURL(record.blob);
    objectUrlCache.set(url, objectUrl);
    return objectUrl;
  } catch (err) {
    console.error("Error leyendo GIF desde IndexedDB:", err);
    return "";
  }
}

export async function deleteCustomGif(url) {
  if (!url || !url.startsWith("idb://")) return;
  const id = url.replace("idb://", "");

  if (objectUrlCache.has(url)) {
    URL.revokeObjectURL(objectUrlCache.get(url));
    objectUrlCache.delete(url);
  }

  try {
    const database = await openMediaDB();
    await new Promise((resolve, reject) => {
      const tx = database.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn("No se pudo borrar el GIF de IndexedDB:", err);
  }
}

// =========================================================
// EXPORTAR E IMPORTAR BACKUP JSON
// =========================================================

export function exportBackupJSON() {
  const payload = {
    app: "GymTrack",
    version: 1,
    exportedAt: new Date().toISOString(),
    routine: getRoutine(),
    logs: getAllLogs(),
    theme: getTheme()
  };
  return JSON.stringify(payload, null, 2);
}

export async function importBackupJSON(jsonString) {
  let parsed;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    throw new Error("El archivo no tiene un formato JSON válido.");
  }

  if (!parsed || !parsed.routine || !parsed.routine.days) {
    throw new Error("El archivo no parece ser un backup válido de GymTrack.");
  }

  await saveRoutine(parsed.routine);

  if (parsed.logs && typeof parsed.logs === "object") {
    await persistAllLogs(parsed.logs);
  }

  if (parsed.theme === "dark" || parsed.theme === "light") {
    saveTheme(parsed.theme);
  }

  return true;
}
