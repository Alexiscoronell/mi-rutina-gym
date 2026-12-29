// =========================================================
// VISTA PRINCIPAL "HOY"
// - Detección automática del día actual (Lun=1 .. Sáb=6, Dom=0)
// - Reseteo automático diario al indexar por fecha YYYY-MM-DD
// - Barra de progreso + Selector de energía 1-5
// - Bloques de calentamiento y cierre
// - Visor de GIF en movimiento con fallback visual
// - Popup de registro (kg, series/reps, nota + timer rápido)
// =========================================================

import { DAY_META } from "../data/defaultRoutine.js";
import {
  getRoutine,
  getTodayDateKey,
  getTodayDayId,
  getLogForDate,
  saveExerciseLog,
  removeExerciseLog,
  setDayBlockDone,
  setDayEnergy,
  getLastExerciseRecord,
  resolveMediaUrl
} from "../storage.js";

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatShortDate(dateKey) {
  if (!dateKey) return "";
  const [y, m, d] = dateKey.split("-");
  return `${d}/${m}/${y}`;
}

export async function renderTodayView(container, ctx) {
  const { selectedDayId } = ctx.getState();
  const realTodayId = getTodayDayId();
  const todayDateKey = getTodayDateKey();

  const routine = getRoutine();
  const todayLog = getLogForDate(todayDateKey);
  const dayData = routine.days[selectedDayId] || null;

  const isViewingRealToday = selectedDayId === realTodayId;
  const loggedExercises = todayLog?.exercises || {};

  // =========================================================
  // 1) TIRA SELECTORA DE DÍAS (LUN - DOM)
  // =========================================================
  const dayStripHtml = `
    <section class="day-strip" aria-label="Días de la semana">
      ${DAY_META.map((d) => {
        const isActive = d.dayId === selectedDayId;
        const isToday = d.dayId === realTodayId;
        const hasLoggedThisDayToday =
          todayLog &&
          todayLog.dayId === d.dayId &&
          Object.keys(todayLog.exercises || {}).length > 0;

        return `
          <button
            type="button"
            class="day-pill ${isActive ? "active" : ""} ${isToday ? "is-today" : ""} ${hasLoggedThisDayToday ? "has-done" : ""}"
            data-select-day="${d.dayId}"
          >
            <span class="day-pill-short">${d.short}</span>
            <span class="day-pill-num">${d.dayId === 0 ? "💤" : `D${d.dayId}`}</span>
          </button>
        `;
      }).join("")}
    </section>
  `;

  // =========================================================
  // 2) PANTALLA DE DOMINGO (DÍA DE DESCANSO)
  // =========================================================
  if (!dayData) {
    const quickDaysHtml = [1, 2, 3, 4, 5, 6]
      .map((id) => {
        const d = routine.days[id];
        if (!d) return "";
        return `
          <button type="button" class="btn btn-secondary btn-block" data-jump-day="${id}" style="justify-content:flex-start; margin-bottom:8px;">
            <span><strong>${escapeHtml(d.shortLabel)} (${escapeHtml(d.dayName)}):</strong> ${escapeHtml(d.title)}</span>
          </button>
        `;
      })
      .join("");

    container.innerHTML = `
      ${dayStripHtml}
      <section class="card hero-card" style="text-align:center; padding: 26px 18px;">
        <div style="font-size: 2.8rem; margin-bottom: 8px;">🧘‍♂️</div>
        <span class="day-badge">Domingo • Recuperación</span>
        <h2 class="hero-title" style="margin-top:4px;">Día de descanso</h2>
        <p class="hero-meta">
          El descanso es clave para recuperar músculo y volver con más fuerza el lunes.
          Si querés recuperar o adelantar una sesión hoy, elegila abajo:
        </p>
      </section>
      <section class="card">
        <h3 style="margin:0 0 12px; font-size:0.95rem;">¿Entrenás igual hoy? Elegí una rutina:</h3>
        ${quickDaysHtml}
      </section>
    `;

    bindDayNavigation(container, ctx);
    container.querySelectorAll("[data-jump-day]").forEach((btn) => {
      btn.addEventListener("click", () => ctx.setSelectedDay(btn.dataset.jumpDay));
    });
    return;
  }

  // =========================================================
  // 3) CÁLCULO DE PROGRESO DEL DÍA
  // =========================================================
  const exercises = dayData.exercises || [];
  const totalExercises = exercises.length;
  const completedCount = exercises.filter((ex) => loggedExercises[ex.id]?.completed).length;
  const progressPct = totalExercises > 0 ? Math.round((completedCount / totalExercises) * 100) : 0;

  const warmupDone = Boolean(todayLog?.warmupDone && todayLog?.dayId === selectedDayId);
  const cooldownDone = Boolean(todayLog?.cooldownDone && todayLog?.dayId === selectedDayId);
  const currentEnergy = todayLog?.energy ?? null;

  // =========================================================
  // 4) ENCABEZADO DEL DÍA + BARRA DE PROGRESO + ENERGÍA 1-5
  // =========================================================
  const heroHtml = `
    <section class="card hero-card">
      <div class="hero-top">
        <div>
          <span class="day-badge">
            ${escapeHtml(dayData.shortLabel)} • ${escapeHtml(dayData.dayName)}
            ${isViewingRealToday ? " • HOY" : " • OTRO DÍA"}
          </span>
          <h2 class="hero-title">${escapeHtml(dayData.title)}</h2>
          <p class="hero-meta">Duración estimada: ${escapeHtml(dayData.duration || "~90 min")}</p>
        </div>
      </div>

      <div class="progress-wrap">
        <div class="progress-header">
          <span>Progreso de hoy</span>
          <span>${completedCount} / ${totalExercises} ejercicios (${progressPct}%)</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width: ${progressPct}%"></div>
        </div>
      </div>

      <div class="energy-row">
        <span class="energy-label">⚡ Energía de hoy (1-5):</span>
        <div class="energy-pills">
          ${[1, 2, 3, 4, 5]
            .map(
              (n) => `
                <button
                  type="button"
                  class="energy-btn ${currentEnergy === n ? "active" : ""}"
                  data-energy="${n}"
                  aria-label="Energía ${n} de 5"
                >
                  ${n}
                </button>
              `
            )
            .join("")}
        </div>
      </div>
    </section>
  `;

  // =========================================================
  // 5) BLOQUE CALENTAMIENTO
  // =========================================================
  const warmupHtml = dayData.warmup
    ? `
      <section class="block-card ${warmupDone ? "done" : ""}">
        <div class="block-content">
          <h3 class="block-title">🔥 Calentamiento</h3>
          <p class="block-desc">${escapeHtml(dayData.warmup)}</p>
        </div>
        <button
          type="button"
          class="check-btn ${warmupDone ? "checked" : ""}"
          data-toggle-block="warmup"
          aria-label="Marcar calentamiento como hecho"
        >
          ${warmupDone ? "✓" : ""}
        </button>
      </section>
    `
    : "";

  // =========================================================
  // 6) LISTA ORDENADA DE EJERCICIOS
  // =========================================================
  const exercisesHtml =
    exercises.length === 0
      ? `
        <div class="card empty-state">
          <div class="empty-state-icon">📝</div>
          <p>Este día no tiene ejercicios cargados. Podés agregarlos desde la pestaña <strong>Rutinas</strong>.</p>
        </div>
      `
      : exercises
          .map((ex, index) => {
            const logEntry = loggedExercises[ex.id] || null;
            const isDone = Boolean(logEntry?.completed);
            const lastRecord = getLastExerciseRecord(ex.id, todayDateKey);

            let lastBadgeHtml = "";
            if (lastRecord) {
              const lastWeightText = lastRecord.noWeight
                ? "Sin peso"
                : lastRecord.weight !== null && lastRecord.weight !== undefined
                ? `${lastRecord.weight} kg`
                : "Hecho";
              lastBadgeHtml = `<span class="badge warning">↺ Último: ${escapeHtml(lastWeightText)}</span>`;
            }

            let loggedSummaryHtml = "";
            if (isDone) {
              const weightLabel = logEntry.noWeight
                ? "Sin peso"
                : logEntry.weight !== null && logEntry.weight !== undefined
                ? `🏋️ ${logEntry.weight} kg`
                : "Completado";

              loggedSummaryHtml = `
                <div class="exercise-logged-summary">
                  <span>Hoy: <strong>${escapeHtml(weightLabel)}</strong> • ${escapeHtml(logEntry.setsRepsDone || ex.setsReps)}</span>
                  ${logEntry.notes ? `<span>“${escapeHtml(logEntry.notes)}”</span>` : ""}
                </div>
              `;
            }

            return `
              <article class="exercise-card ${isDone ? "completed" : ""}" data-exercise-id="${escapeHtml(ex.id)}">
                <div class="exercise-top">
                  <div class="exercise-order">${index + 1}</div>

                  <div class="exercise-main">
                    <h4 class="exercise-name">${escapeHtml(ex.name)}</h4>

                    <div class="exercise-badges">
                      <span class="badge accent">📋 ${escapeHtml(ex.setsReps)}</span>
                      ${ex.restText ? `<span class="badge">⏱️ ${escapeHtml(ex.restText)}</span>` : ""}
                      ${ex.muscle ? `<span class="badge">💪 ${escapeHtml(ex.muscle)}</span>` : ""}
                      ${lastBadgeHtml}
                    </div>

                    ${ex.notes ? `<p class="exercise-note">💡 ${escapeHtml(ex.notes)}</p>` : ""}
                    ${loggedSummaryHtml}
                  </div>

                  <button
                    type="button"
                    class="check-btn ${isDone ? "checked" : ""}"
                    data-log-exercise="${escapeHtml(ex.id)}"
                    aria-label="${isDone ? "Editar o destildar ejercicio" : "Tildar y registrar ejercicio"}"
                  >
                    ${isDone ? "✓" : ""}
                  </button>
                </div>

                <div class="exercise-actions">
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm"
                    data-view-gif="${escapeHtml(ex.id)}"
                  >
                    🎬 Ver movimiento
                  </button>

                  ${
                    ex.restSeconds > 0
                      ? `
                        <button
                          type="button"
                          class="btn btn-secondary btn-sm"
                          data-start-rest="${ex.restSeconds}"
                          data-rest-name="${escapeHtml(ex.name)}"
                        >
                          ⏱️ Descanso (${ex.restSeconds}s)
                        </button>
                      `
                      : ""
                  }

                  ${
                    isDone
                      ? `
                        <button
                          type="button"
                          class="btn btn-ghost btn-sm"
                          data-log-exercise="${escapeHtml(ex.id)}"
                        >
                          ✏️ Editar registro
                        </button>
                      `
                      : ""
                  }
                </div>
              </article>
            `;
          })
          .join("");

  // =========================================================
  // 7) BLOQUE CIERRE (CARDIO + ESTIRAMIENTOS)
  // =========================================================
  const cooldownHtml = dayData.cooldown
    ? `
      <section class="block-card ${cooldownDone ? "done" : ""}" style="margin-top:14px;">
        <div class="block-content">
          <h3 class="block-title">🏁 Cierre (Cardio + Estiramientos)</h3>
          <p class="block-desc">${escapeHtml(dayData.cooldown)}</p>
        </div>
        <button
          type="button"
          class="check-btn ${cooldownDone ? "checked" : ""}"
          data-toggle-block="cooldown"
          aria-label="Marcar cierre como hecho"
        >
          ${cooldownDone ? "✓" : ""}
        </button>
      </section>
    `
    : "";

  // Render final
  container.innerHTML = `
    ${dayStripHtml}
    ${heroHtml}
    ${warmupHtml}
    <div class="section-heading">
      <h3>Orden de ejercicios (${totalExercises})</h3>
      ${
        !isViewingRealToday
          ? `<button type="button" class="btn btn-ghost btn-sm" id="btn-go-real-today">Volver a hoy</button>`
          : ""
      }
    </div>
    <section class="exercise-list">
      ${exercisesHtml}
    </section>
    ${cooldownHtml}
  `;

  // =========================================================
  // EVENTOS DE LA VISTA
  // =========================================================
  bindDayNavigation(container, ctx);

  container.querySelector("#btn-go-real-today")?.addEventListener("click", () => {
    ctx.setSelectedDay(realTodayId);
  });

  // Energía 1-5
  container.querySelectorAll("[data-energy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const val = Number(btn.dataset.energy);
      await setDayEnergy(todayDateKey, selectedDayId, val);
      ctx.rerender();
    });
  });

  // Calentamiento y Cierre
  container.querySelectorAll("[data-toggle-block]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const block = btn.dataset.toggleBlock;
      const nextVal = block === "warmup" ? !warmupDone : !cooldownDone;
      await setDayBlockDone(todayDateKey, selectedDayId, block, nextVal);
      if (nextVal) {
        ctx.showToast(
          block === "warmup" ? "¡Calentamiento completado!" : "¡Excelente! Sesión cerrada.",
          "success"
        );
      }
      ctx.rerender();
    });
  });

  // Botón cronómetro de descanso
  container.querySelectorAll("[data-start-rest]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ctx.startRestTimer(Number(btn.dataset.startRest), btn.dataset.restName);
    });
  });

  // Botón ver GIF en movimiento
  container.querySelectorAll("[data-view-gif]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ex = exercises.find((e) => e.id === btn.dataset.viewGif);
      if (ex) openGifModal(ex, ctx);
    });
  });

  // Checkbox / Editar registro -> abre Popup de carga de peso
  container.querySelectorAll("[data-log-exercise]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ex = exercises.find((e) => e.id === btn.dataset.logExercise);
      if (ex) {
        const existingLog = loggedExercises[ex.id] || null;
        openExerciseLogModal({
          exercise: ex,
          existingLog,
          todayDateKey,
          selectedDayId,
          ctx
        });
      }
    });
  });
}

function bindDayNavigation(container, ctx) {
  container.querySelectorAll("[data-select-day]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ctx.setSelectedDay(btn.dataset.selectDay);
    });
  });
}

// =========================================================
// MODAL 1: VISOR DE GIF EN MOVIMIENTO CON FALLBACK
// =========================================================

async function openGifModal(exercise, ctx) {
  const resolvedUrl = await resolveMediaUrl(exercise.gifUrl);

  ctx.openModal({
    title: exercise.name,
    contentHtml: `
      <div class="gif-viewer-box" id="gif-viewer-box">
        ${
          resolvedUrl
            ? `<img src="${escapeHtml(resolvedUrl)}" alt="Demostración de ${escapeHtml(exercise.name)}" id="gif-preview-img" />`
            : buildGifFallbackHtml(exercise)
        }
      </div>

      <div class="exercise-badges" style="margin-bottom:10px;">
        <span class="badge accent">📋 ${escapeHtml(exercise.setsReps)}</span>
        ${exercise.restText ? `<span class="badge">⏱️ Descanso: ${escapeHtml(exercise.restText)}</span>` : ""}
        ${exercise.muscle ? `<span class="badge">💪 ${escapeHtml(exercise.muscle)}</span>` : ""}
      </div>

      ${
        exercise.notes
          ? `<p class="exercise-note" style="margin-bottom:14px;">💡 <strong>Técnica:</strong> ${escapeHtml(exercise.notes)}</p>`
          : ""
      }

      <button type="button" class="btn btn-primary btn-block" id="btn-close-gif">Entendido</button>
    `,
    onMount: (modalEl) => {
      const img = modalEl.querySelector("#gif-preview-img");
      const box = modalEl.querySelector("#gif-viewer-box");
      if (img) {
        img.addEventListener("error", () => {
          box.innerHTML = buildGifFallbackHtml(exercise);
        });
      }
      modalEl.querySelector("#btn-close-gif")?.addEventListener("click", () => ctx.closeModal());
    }
  });
}

function buildGifFallbackHtml(exercise) {
  const expectedPath =
    exercise.gifUrl && !exercise.gifUrl.startsWith("idb://")
      ? exercise.gifUrl
      : "assets/gifs/tu-ejercicio.gif";

  return `
    <div class="gif-fallback">
      <div class="gif-fallback-anim">🏋️‍♀️</div>
      <p style="margin:0 0 6px; font-weight:700; color:var(--text-primary);">
        GIF todavía no cargado
      </p>
      <p style="margin:0; font-size:0.8rem;">
        Guardá el archivo en tu repo con este nombre o cargalo desde <strong>Rutinas → Editar</strong>:
      </p>
      <code>${escapeHtml(expectedPath)}</code>
    </div>
  `;
}

// =========================================================
// MODAL 2: POPUP AL TILDAR EJERCICIO (CARGAR PESO Y DATOS)
// =========================================================

function openExerciseLogModal({ exercise, existingLog, todayDateKey, selectedDayId, ctx }) {
  const lastRecord = getLastExerciseRecord(exercise.id, todayDateKey);
  const isEditing = Boolean(existingLog?.completed);

  const defaultNoWeight = isEditing
    ? Boolean(existingLog.noWeight)
    : exercise.hasWeight === false;

  const defaultWeight = isEditing
    ? existingLog.weight ?? ""
    : lastRecord && !lastRecord.noWeight && lastRecord.weight !== null
    ? lastRecord.weight
    : "";

  const defaultSetsReps = isEditing
    ? existingLog.setsRepsDone || exercise.setsReps
    : exercise.setsReps;

  const defaultNotes = isEditing ? existingLog.notes || "" : "";

  const lastHintHtml = lastRecord
    ? `<p class="form-hint">Última vez (${formatShortDate(lastRecord.date)}): <strong>${
        lastRecord.noWeight ? "Sin peso" : `${lastRecord.weight ?? "-"} kg`
      }</strong> • ${escapeHtml(lastRecord.setsRepsDone || "")}</p>`
    : `<p class="form-hint">Primer registro guardado para este ejercicio.</p>`;

  ctx.openModal({
    title: isEditing ? "Editar registro de hoy" : "Registrar ejercicio",
    contentHtml: `
      <form id="exercise-log-form">
        <p style="margin:0 0 12px; font-weight:700; color:var(--accent);">${escapeHtml(exercise.name)}</p>

        <div class="form-group">
          <label class="checkbox-row">
            <input type="checkbox" id="log-no-weight" ${defaultNoWeight ? "checked" : ""} />
            <span>Ejercicio sin peso adicional (peso corporal / tiempo)</span>
          </label>
        </div>

        <div class="form-row">
          <div class="form-group" id="weight-input-group">
            <label class="form-label" for="log-weight">Peso usado (kg)</label>
            <input
              type="number"
              step="0.5"
              min="0"
              inputmode="decimal"
              id="log-weight"
              class="form-input"
              placeholder="Ej: 20"
              value="${escapeHtml(defaultWeight)}"
              ${defaultNoWeight ? "disabled" : ""}
            />
          </div>

          <div class="form-group">
            <label class="form-label" for="log-sets-reps">Series x Reps / Tiempo</label>
            <input
              type="text"
              id="log-sets-reps"
              class="form-input"
              placeholder="Ej: 4 x 10"
              value="${escapeHtml(defaultSetsReps)}"
              required
            />
          </div>
        </div>

        ${lastHintHtml}

        <div class="form-group" style="margin-top:12px;">
          <label class="form-label" for="log-notes">Notas rápidas de hoy (opcional)</label>
          <textarea
            id="log-notes"
            class="form-textarea"
            placeholder="Ej: Salió cómodo, subir 2.5 kg la próxima semana"
          >${escapeHtml(defaultNotes)}</textarea>
        </div>

        ${
          !isEditing && exercise.restSeconds > 0
            ? `
              <div class="form-group">
                <label class="checkbox-row">
                  <input type="checkbox" id="log-start-timer" checked />
                  <span>Iniciar descanso de ${exercise.restSeconds}s al guardar</span>
                </label>
              </div>
            `
            : ""
        }

        <div class="modal-actions">
          ${
            isEditing
              ? `<button type="button" class="btn btn-danger" id="btn-uncheck-exercise">Destildar</button>`
              : `<button type="button" class="btn btn-secondary" id="btn-cancel-log">Cancelar</button>`
          }
          <button type="submit" class="btn btn-success">
            ${isEditing ? "💾 Actualizar" : "✓ Guardar y tildar"}
          </button>
        </div>
      </form>
    `,
    onMount: (modalEl) => {
      const form = modalEl.querySelector("#exercise-log-form");
      const noWeightCb = modalEl.querySelector("#log-no-weight");
      const weightInput = modalEl.querySelector("#log-weight");
      const setsRepsInput = modalEl.querySelector("#log-sets-reps");
      const notesInput = modalEl.querySelector("#log-notes");
      const startTimerCb = modalEl.querySelector("#log-start-timer");

      if (!defaultNoWeight) {
        setTimeout(() => weightInput?.focus(), 60);
      }

      noWeightCb.addEventListener("change", () => {
        weightInput.disabled = noWeightCb.checked;
        if (noWeightCb.checked) weightInput.value = "";
      });

      modalEl.querySelector("#btn-cancel-log")?.addEventListener("click", () => {
        ctx.closeModal();
      });

      modalEl.querySelector("#btn-uncheck-exercise")?.addEventListener("click", async () => {
        await removeExerciseLog(todayDateKey, exercise.id);
        ctx.closeModal();
        ctx.showToast("Ejercicio destildado de hoy.", "info");
        ctx.rerender();
      });

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const noWeight = noWeightCb.checked;
        const rawWeight = weightInput.value.trim();

        if (!noWeight && rawWeight === "") {
          ctx.showToast("Ingresá el peso en kg o marcá 'sin peso'.", "error");
          weightInput.focus();
          return;
        }

        const parsedWeight = noWeight ? null : Number(rawWeight);
        if (!noWeight && (Number.isNaN(parsedWeight) || parsedWeight < 0)) {
          ctx.showToast("Ingresá un peso válido en kg.", "error");
          return;
        }

        await saveExerciseLog(todayDateKey, selectedDayId, exercise, {
          noWeight,
          weight: parsedWeight,
          setsRepsDone: setsRepsInput.value.trim() || exercise.setsReps,
          notes: notesInput.value
        });

        ctx.closeModal();
        ctx.showToast("¡Ejercicio guardado en tu historial!", "success");

        if (startTimerCb?.checked && exercise.restSeconds > 0) {
          ctx.startRestTimer(exercise.restSeconds, exercise.name);
        }

        ctx.rerender();
      });
    }
  });
}
