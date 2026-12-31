// =========================================================
// CONTROLADOR PRINCIPAL DE LA APP (NAVEGACIÓN, AUTH, TEMA,
// MODALES, TOASTS Y CRONÓMETRO DE DESCANSO)
// =========================================================

import { initUIEffects, applyStaggerToCards } from "./uiEffects.js";
import {
  isFirebaseConfigured,
  subscribeAuth,
  signInWithGoogle,
  signOutUser
} from "./firebaseConfig.js";
import {
  getTheme,
  saveTheme,
  getTodayDateKey,
  getTodayDayId,
  setSyncUser,
  onSyncStatusChange
} from "./storage.js";
import { renderTodayView } from "./views/todayView.js";

// =========================================================
// ESTADO GLOBAL
// =========================================================

const state = {
  currentView: "today",
  selectedDayId: getTodayDayId(), // 1=Lun ... 6=Sáb, 0=Dom
  todayDateKey: getTodayDateKey(),
  user: null
};

// Elementos del DOM
const mainEl = document.getElementById("app-main");
const headerDateLabel = document.getElementById("header-date-label");
const themeToggleBtn = document.getElementById("btn-theme-toggle");
const themeIconEl = document.getElementById("theme-icon");
const metaThemeColor = document.getElementById("meta-theme-color");
const authStatusBtn = document.getElementById("btn-auth-status");
const syncDotEl = document.getElementById("sync-dot");
const authStatusLabel = document.getElementById("auth-status-label");
const navButtons = document.querySelectorAll(".bottom-nav .nav-item");

// Modal DOM
const modalRoot = document.getElementById("modal-root");
const modalTitle = document.getElementById("modal-title");
const modalBody = document.getElementById("modal-body");
const modalCloseBtn = document.getElementById("modal-close");

// Toast DOM
const toastContainer = document.getElementById("toast-container");

// Cronómetro DOM
const restTimerBar = document.getElementById("rest-timer-bar");
const timerExerciseNameEl = document.getElementById("timer-exercise-name");
const timerDisplayEl = document.getElementById("timer-display");
const timerMinusBtn = document.getElementById("timer-minus");
const timerPlusBtn = document.getElementById("timer-plus");
const timerToggleBtn = document.getElementById("timer-toggle");
const timerCloseBtn = document.getElementById("timer-close");

// =========================================================
// TEMA OSCURO / CLARO
// =========================================================

export function applyTheme(theme) {
  const safeTheme = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", safeTheme);
  saveTheme(safeTheme);

  if (themeIconEl) {
    themeIconEl.textContent = safeTheme === "dark" ? "☀️" : "🌙";
  }
  if (metaThemeColor) {
    metaThemeColor.setAttribute("content", safeTheme === "dark" ? "#06080d" : "#e2e8f0");
  }
}

export function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "dark";
  applyTheme(current === "dark" ? "light" : "dark");
}

// =========================================================
// TOASTS
// =========================================================

export function showToast(message, type = "info") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(-8px)";
    toast.style.transition = "all 0.2s ease";
    setTimeout(() => toast.remove(), 220);
  }, 2800);
}

// =========================================================
// SISTEMA DE MODALES / POPUPS
// =========================================================

export function openModal({ title, contentHtml, onMount }) {
  modalTitle.textContent = title || "";
  modalBody.innerHTML = contentHtml || "";
  modalRoot.classList.remove("hidden");
  document.body.style.overflow = "hidden";

  if (typeof onMount === "function") {
    onMount(modalBody);
  }
}

export function closeModal() {
  modalRoot.classList.add("hidden");
  modalBody.innerHTML = "";
  document.body.style.overflow = "";
}

modalCloseBtn.addEventListener("click", closeModal);
modalRoot.addEventListener("click", (e) => {
  if (e.target === modalRoot) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modalRoot.classList.contains("hidden")) {
    closeModal();
  }
});

// =========================================================
// CRONÓMETRO DE DESCANSO FLOTANTE
// =========================================================

const timerState = {
  remaining: 0,
  running: false,
  intervalId: null
};

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(safe / 60)).padStart(2, "0");
  const secs = String(safe % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function playBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // Algunos navegadores bloquean audio si no hubo interacción reciente
  }
  if (navigator.vibrate) {
    navigator.vibrate([180, 90, 180]);
  }
}

function updateTimerUI() {
  timerDisplayEl.textContent = formatClock(timerState.remaining);
  timerToggleBtn.textContent = timerState.running ? "⏸" : "▶";
}

function stopTimerInterval() {
  if (timerState.intervalId) {
    clearInterval(timerState.intervalId);
    timerState.intervalId = null;
  }
  timerState.running = false;
}

function resumeTimer() {
  if (timerState.running || timerState.remaining <= 0) return;
  timerState.running = true;
  updateTimerUI();

  timerState.intervalId = setInterval(() => {
    timerState.remaining -= 1;
    updateTimerUI();

    if (timerState.remaining <= 0) {
      stopTimerInterval();
      updateTimerUI();
      playBeep();
      showToast("¡Tiempo de descanso terminado! Vamos con la siguiente serie.", "success");
    }
  }, 1000);
}

export function startRestTimer(seconds = 60, exerciseName = "Descanso") {
  stopTimerInterval();
  timerState.remaining = Math.max(5, Number(seconds) || 60);
  timerExerciseNameEl.textContent = exerciseName;
  restTimerBar.classList.remove("hidden");
  updateTimerUI();
  resumeTimer();
}

function closeRestTimer() {
  stopTimerInterval();
  restTimerBar.classList.add("hidden");
}

timerMinusBtn.addEventListener("click", () => {
  timerState.remaining = Math.max(0, timerState.remaining - 15);
  updateTimerUI();
  if (timerState.remaining === 0) stopTimerInterval();
});

timerPlusBtn.addEventListener("click", () => {
  timerState.remaining += 15;
  updateTimerUI();
  if (!timerState.running) resumeTimer();
});

timerToggleBtn.addEventListener("click", () => {
  if (timerState.running) {
    stopTimerInterval();
    updateTimerUI();
  } else {
    if (timerState.remaining === 0) timerState.remaining = 60;
    resumeTimer();
  }
});

timerCloseBtn.addEventListener("click", closeRestTimer);

// =========================================================
// AUTENTICACIÓN GOOGLE / MODO LOCAL
// =========================================================

export async function handleGoogleSignIn() {
  if (!isFirebaseConfigured()) {
    showToast("Todavía falta pegar tus credenciales en js/firebaseConfig.js (Paso 4).", "error");
    return;
  }
  try {
    await signInWithGoogle();
    showToast("Sesión iniciada con Google. Sincronizando datos...", "success");
  } catch (err) {
    console.error(err);
    showToast("No se pudo iniciar sesión con Google.", "error");
  }
}

export async function handleSignOut() {
  try {
    await signOutUser();
    showToast("Cerraste sesión. Seguís trabajando en Modo Local.", "info");
  } catch (err) {
    console.error(err);
    showToast("Error al cerrar sesión.", "error");
  }
}

function updateHeaderDate() {
  const formatted = new Intl.DateTimeFormat("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "short"
  }).format(new Date());
  headerDateLabel.textContent = formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

// =========================================================
// CONTEXTO COMPARTIDO PARA TODAS LAS VISTAS
// =========================================================

const appContext = {
  getState: () => ({ ...state }),
  setSelectedDay: (dayId) => {
    state.selectedDayId = Number(dayId);
    renderCurrentView();
  },
  navigate: (viewName) => {
    state.currentView = viewName;
    navButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewName);
    });
    renderCurrentView();
  },
  rerender: () => renderCurrentView(),
  openModal,
  closeModal,
  showToast,
  startRestTimer,
  toggleTheme,
  applyTheme,
  handleGoogleSignIn,
  handleSignOut
};

// =========================================================
// ROUTER DE VISTAS
// =========================================================

async function renderCurrentView() {
  // Verifica si cambió el día calendario (ej. dejó la app abierta de ayer a hoy)
  const freshTodayKey = getTodayDateKey();
  if (freshTodayKey !== state.todayDateKey) {
    state.todayDateKey = freshTodayKey;
    state.selectedDayId = getTodayDayId();
    updateHeaderDate();
  }

  try {
    if (state.currentView === "today") {
      await renderTodayView(mainEl, appContext);
      applyStaggerToCards();
      return;
    }

    if (state.currentView === "editor") {
      const mod = await import("./views/editorView.js");
      await mod.renderEditorView(mainEl, appContext);
      return;
    }

    if (state.currentView === "stats") {
      const mod = await import("./views/statsView.js");
      await mod.renderStatsView(mainEl, appContext);
      return;
    }

    if (state.currentView === "settings") {
      const mod = await import("./views/settingsView.js");
      await mod.renderSettingsView(mainEl, appContext);
      return;
    }
  } catch (err) {
    console.warn("Vista aún no cargada o con error:", err);
    mainEl.innerHTML = `
      <div class="card empty-state">
        <div class="empty-state-icon">🚧</div>
        <h3>Sección pendiente del Paso 3</h3>
        <p>Pegá los archivos del Paso 3 (<code>editorView.js</code>, <code>statsView.js</code> y <code>settingsView.js</code>) para activar esta pestaña.</p>
        <button type="button" class="btn btn-primary" id="btn-back-today">Volver a Hoy</button>
      </div>
    `;
    mainEl.querySelector("#btn-back-today")?.addEventListener("click", () => {
      appContext.navigate("today");
    });
  }
}

// =========================================================
// INICIALIZACIÓN
// =========================================================

function init() {
  applyTheme(getTheme());
  updateHeaderDate();

  // Inicializar efectos visuales, fondo parallax y partículas
  initUIEffects();

  // Navegación inferior
  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      appContext.navigate(btn.dataset.view);
    });
  });

  // Botón tema en header
  themeToggleBtn.addEventListener("click", toggleTheme);

  // Botón cuenta/sync en header
  authStatusBtn.addEventListener("click", () => {
    if (state.user) {
      appContext.navigate("settings");
    } else if (isFirebaseConfigured()) {
      handleGoogleSignIn();
    } else {
      appContext.navigate("settings");
    }
  });

  // Indicador de estado de sincronización
  onSyncStatusChange((status, user) => {
    syncDotEl.className = `sync-dot ${status}`;
    if (!user) {
      authStatusLabel.textContent = "Local";
    } else if (status === "syncing") {
      authStatusLabel.textContent = "Sincronizando";
    } else if (status === "online") {
      const firstName = (user.displayName || "Nube").split(" ")[0];
      authStatusLabel.textContent = firstName;
    } else {
      authStatusLabel.textContent = "Offline";
    }
  });

  // Suscripción de autenticación Firebase
  subscribeAuth(async (user) => {
    state.user = user || null;
    if (user) {
      await setSyncUser(user);
    } else {
      await setSyncUser(null);
    }
    renderCurrentView();
  });

  // Al volver a abrir la app desde segundo plano, refresca fecha/día automáticamente
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      const freshKey = getTodayDateKey();
      if (freshKey !== state.todayDateKey) {
        state.todayDateKey = freshKey;
        state.selectedDayId = getTodayDayId();
        updateHeaderDate();
        renderCurrentView();
      }
    }
  });

  // Render inicial inmediato (offline-first)
  renderCurrentView();
}

init();
