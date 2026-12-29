// =========================================================
// VISTA "RUTINAS" (EDITOR COMPLETO DE DÍAS Y EJERCICIOS)
// - Elegir cualquier día del 1 al 6 (Lunes a Sábado)
// - Reordenar ejercicios (Subir ▲ / Bajar ▼)
// - Editar datos del día (título, calentamiento, cierre)
// - Agregar, editar y eliminar ejercicios
// - Cargar GIF por URL, ruta local o subiendo archivo desde el celu (IndexedDB)
// =========================================================

import { DAY_META } from "../data/defaultRoutine.js";
import {
  getRoutine,
  saveRoutine,
  saveCustomGif,
  resolveMediaUrl,
  deleteCustomGif
} from "../storage.js";

let editorSelectedDayId = 1;

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function generateExerciseId(dayId) {
  return `d${dayId}-ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function isGifUsedElsewhere(routine, gifUrl, excludeExerciseId) {
  if (!gifUrl) return false;
  for (const day of Object.values(routine.days || {})) {
    for (const ex of day.exercises || []) {
      if (ex.id !== excludeExerciseId && ex.gifUrl === gifUrl) {
        return true;
      }
    }
  }
  return false;
}

export async function renderEditorView(container, ctx) {
  const routine = getRoutine();
  const stateDay = ctx.getState().selectedDayId;

  // Si venimos de un día válido (1-6) y todavía no elegimos otro manualmente
  if (!routine.days[editorSelectedDayId]) {
    editorSelectedDayId = stateDay >= 1 && stateDay <= 6 ? stateDay : 1;
  }

  const dayData = routine.days[editorSelectedDayId];
  const exercises = dayData?.exercises || [];

  // Selector de días 1 al 6
  const editableDays = DAY_META.filter((d) => d.dayId >= 1 && d.dayId <= 6);
  const dayStripHtml = `
    <section class="day-strip" style="grid-template-columns: repeat(6, 1fr);" aria-label="Elegir día a editar">
      ${editableDays
        .map((d) => {
          const isActive = d.dayId === editorSelectedDayId;
          return `
            <button
              type="button"
              class="day-pill ${isActive ? "active" : ""}"
              data-editor-day="${d.dayId}"
            >
              <span class="day-pill-short">${d.short}</span>
              <span class="day-pill-num">D${d.dayId}</span>
            </button>
          `;
        })
        .join("")}
    </section>
  `;

  // Encabezado del día editable
  const dayHeaderHtml = `
    <section class="card hero-card">
      <div class="hero-top">
        <div>
          <span class="day-badge">Editando ${escapeHtml(dayData.shortLabel)} • ${escapeHtml(dayData.dayName)}</span>
          <h2 class="hero-title">${escapeHtml(dayData.title)}</h2>
          <p class="hero-meta">Duración: ${escapeHtml(dayData.duration || "~90 min")} • ${exercises.length} ejercicios</p>
        </div>
      </div>

      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px;">
        <button type="button" class="btn btn-primary" id="btn-add-exercise" style="flex:1;">
          ➕ Agregar ejercicio
        </button>
        <button type="button" class="btn btn-secondary" id="btn-edit-day-info">
          ✏️ Editar día
        </button>
      </div>
    </section>
  `;

  // Lista de ejercicios con orden, edición y borrado
  const listHtml =
    exercises.length === 0
      ? `
        <div class="card empty-state">
          <div class="empty-state-icon">📋</div>
          <p>No hay ejercicios en este día. Tocá <strong>Agregar ejercicio</strong> para empezar.</p>
        </div>
      `
      : exercises
          .map((ex, idx) => {
            const gifSourceLabel = !ex.gifUrl
              ? "Sin GIF"
              : ex.gifUrl.startsWith("idb://")
              ? "GIF subido"
              : ex.gifUrl.startsWith("http")
              ? "GIF por URL"
              : "GIF local";

            return `
              <article class="editor-item">
                <div class="editor-reorder">
                  <button
                    type="button"
                    class="reorder-btn"
                    data-move-up="${idx}"
                    ${idx === 0 ? "disabled" : ""}
                    aria-label="Subir ejercicio"
                    title="Subir"
                  >▲</button>
                  <button
                    type="button"
                    class="reorder-btn"
                    data-move-down="${idx}"
                    ${idx === exercises.length - 1 ? "disabled" : ""}
                    aria-label="Bajar ejercicio"
                    title="Bajar"
                  >▼</button>
                </div>

                <div class="editor-item-info">
                  <h4 class="editor-item-title">${idx + 1}. ${escapeHtml(ex.name)}</h4>
                  <p class="editor-item-sub">
                    ${escapeHtml(ex.setsReps)}
                    ${ex.restText ? ` • Desc. ${escapeHtml(ex.restText)}` : ""}
                    ${ex.muscle ? ` • ${escapeHtml(ex.muscle)}` : ""}
                    • 🎬 ${gifSourceLabel}
                  </p>
                </div>

                <div class="editor-item-actions">
                  <button
                    type="button"
                    class="icon-btn"
                    data-edit-ex="${escapeHtml(ex.id)}"
                    aria-label="Editar ejercicio"
                    title="Editar"
                  >✏️</button>
                  <button
                    type="button"
                    class="icon-btn"
                    data-delete-ex="${escapeHtml(ex.id)}"
                    aria-label="Eliminar ejercicio"
                    title="Eliminar"
                    style="color:var(--danger);"
                  >🗑️</button>
                </div>
              </article>
            `;
          })
          .join("");

  container.innerHTML = `
    ${dayStripHtml}
    ${dayHeaderHtml}
    <div class="section-heading">
      <h3>Orden de la rutina (${exercises.length})</h3>
      <span style="font-size:0.75rem; color:var(--text-muted);">Usá ▲ ▼ para reordenar</span>
    </div>
    <section>
      ${listHtml}
    </section>
  `;

  // =========================================================
  // EVENTOS
  // =========================================================

  container.querySelectorAll("[data-editor-day]").forEach((btn) => {
    btn.addEventListener("click", () => {
      editorSelectedDayId = Number(btn.dataset.editorDay);
      renderEditorView(container, ctx);
    });
  });

  container.querySelector("#btn-add-exercise")?.addEventListener("click", () => {
    openExerciseFormModal({
      dayId: editorSelectedDayId,
      exercise: null,
      ctx,
      onSaved: () => renderEditorView(container, ctx)
    });
  });

  container.querySelector("#btn-edit-day-info")?.addEventListener("click", () => {
    openDayInfoModal({
      dayId: editorSelectedDayId,
      dayData,
      ctx,
      onSaved: () => renderEditorView(container, ctx)
    });
  });

  // Subir ejercicio
  container.querySelectorAll("[data-move-up]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.dataset.moveUp);
      if (idx <= 0) return;
      const freshRoutine = getRoutine();
      const arr = freshRoutine.days[editorSelectedDayId].exercises;
      [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
      await saveRoutine(freshRoutine);
      renderEditorView(container, ctx);
    });
  });

  // Bajar ejercicio
  container.querySelectorAll("[data-move-down]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.dataset.moveDown);
      const freshRoutine = getRoutine();
      const arr = freshRoutine.days[editorSelectedDayId].exercises;
      if (idx >= arr.length - 1) return;
      [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
      await saveRoutine(freshRoutine);
      renderEditorView(container, ctx);
    });
  });

  // Editar ejercicio
  container.querySelectorAll("[data-edit-ex]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ex = exercises.find((e) => e.id === btn.dataset.editEx);
      if (!ex) return;
      openExerciseFormModal({
        dayId: editorSelectedDayId,
        exercise: ex,
        ctx,
        onSaved: () => renderEditorView(container, ctx)
      });
    });
  });

  // Eliminar ejercicio
  container.querySelectorAll("[data-delete-ex]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ex = exercises.find((e) => e.id === btn.dataset.deleteEx);
      if (!ex) return;
      openDeleteConfirmModal({
        dayId: editorSelectedDayId,
        exercise: ex,
        ctx,
        onDeleted: () => renderEditorView(container, ctx)
      });
    });
  });
}

// =========================================================
// MODAL: AGREGAR / EDITAR EJERCICIO (CON CARGA DE GIF)
// =========================================================

async function openExerciseFormModal({ dayId, exercise, ctx, onSaved }) {
  const isEdit = Boolean(exercise);
  let currentGifUrl = exercise?.gifUrl || "";
  let initialPreviewUrl = await resolveMediaUrl(currentGifUrl);
  let pendingUploadedGifUrl = null;

  ctx.openModal({
    title: isEdit ? "Editar ejercicio" : "Nuevo ejercicio",
    contentHtml: `
      <form id="editor-ex-form">
        <div class="form-group">
          <label class="form-label" for="ex-name">Nombre del ejercicio *</label>
          <input
            type="text"
            id="ex-name"
            class="form-input"
            placeholder="Ej: Sentadilla búlgara con mancuernas"
            value="${escapeHtml(exercise?.name || "")}"
            required
          />
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="ex-sets-reps">Series x Reps *</label>
            <input
              type="text"
              id="ex-sets-reps"
              class="form-input"
              placeholder="Ej: 4 x 10-12"
              value="${escapeHtml(exercise?.setsReps || "3 x 12")}"
              required
            />
          </div>

          <div class="form-group">
            <label class="form-label" for="ex-muscle">Grupo muscular</label>
            <input
              type="text"
              id="ex-muscle"
              class="form-input"
              placeholder="Ej: Glúteo / Piernas"
              value="${escapeHtml(exercise?.muscle || "")}"
            />
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="ex-rest-text">Descanso (texto)</label>
            <input
              type="text"
              id="ex-rest-text"
              class="form-input"
              placeholder="Ej: 60-90 s"
              value="${escapeHtml(exercise?.restText || "60 s")}"
            />
          </div>

          <div class="form-group">
            <label class="form-label" for="ex-rest-sec">Cronómetro (segundos)</label>
            <input
              type="number"
              min="0"
              max="600"
              step="5"
              id="ex-rest-sec"
              class="form-input"
              value="${escapeHtml(exercise?.restSeconds ?? 60)}"
            />
          </div>
        </div>

        <div class="form-group">
          <label class="checkbox-row">
            <input type="checkbox" id="ex-has-weight" ${exercise?.hasWeight !== false ? "checked" : ""} />
            <span>Usa peso en kg (desmarcar para planchas, cardio o estiramientos)</span>
          </label>
        </div>

        <div class="form-group">
          <label class="form-label" for="ex-notes">Notas técnicas / Cómo se hace</label>
          <textarea
            id="ex-notes"
            class="form-textarea"
            placeholder="Ej: Espalda recta, bajada controlada, pausar 1 segundo abajo."
          >${escapeHtml(exercise?.notes || "")}</textarea>
        </div>

        <div class="form-group">
          <label class="form-label" for="ex-gif-url">Imagen en movimiento (URL de GIF o ruta local)</label>
          <input
            type="text"
            id="ex-gif-url"
            class="form-input"
            placeholder="https://...gif o assets/gifs/mi-ejercicio.gif"
            value="${escapeHtml(currentGifUrl.startsWith("idb://") ? "" : currentGifUrl)}"
          />
          <p class="form-hint">
            Podés pegar el link directo de un GIF de internet o subir uno desde tu galería abajo:
          </p>
        </div>

        <div class="form-group">
          <label class="form-label" for="ex-gif-file">O subir archivo (.gif / .webp / imagen) desde tu dispositivo</label>
          <input
            type="file"
            id="ex-gif-file"
            class="form-input"
            accept="image/gif,image/webp,image/png,image/jpeg"
          />
          <p class="form-hint">Los archivos subidos se guardan localmente en este navegador (IndexedDB, máx. 12 MB).</p>
        </div>

        <div class="gif-viewer-box" id="editor-gif-preview" style="min-height:150px; max-height:220px;">
          ${
            initialPreviewUrl
              ? `<img src="${escapeHtml(initialPreviewUrl)}" alt="Vista previa del movimiento" />`
              : `<div class="gif-fallback" style="padding:14px;"><p style="margin:0; font-size:0.82rem;">Vista previa del GIF</p></div>`
          }
        </div>

        ${
          currentGifUrl
            ? `<button type="button" class="btn btn-ghost btn-sm" id="btn-clear-gif" style="margin-bottom:8px;">✕ Quitar GIF actual</button>`
            : ""
        }

        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" id="btn-cancel-ex">Cancelar</button>
          <button type="submit" class="btn btn-primary">${isEdit ? "💾 Guardar cambios" : "➕ Agregar a la rutina"}</button>
        </div>
      </form>
    `,
    onMount: (modalEl) => {
      const form = modalEl.querySelector("#editor-ex-form");
      const gifUrlInput = modalEl.querySelector("#ex-gif-url");
      const gifFileInput = modalEl.querySelector("#ex-gif-file");
      const previewBox = modalEl.querySelector("#editor-gif-preview");

      function updatePreview(src) {
        if (!src) {
          previewBox.innerHTML = `<div class="gif-fallback" style="padding:14px;"><p style="margin:0; font-size:0.82rem;">Sin imagen cargada</p></div>`;
          return;
        }
        previewBox.innerHTML = `<img src="${escapeHtml(src)}" alt="Vista previa" />`;
        const img = previewBox.querySelector("img");
        img?.addEventListener("error", () => {
          previewBox.innerHTML = `<div class="gif-fallback" style="padding:14px;"><p style="margin:0; font-size:0.82rem;">No se pudo previsualizar esta ruta todavía.</p></div>`;
        });
      }

      gifUrlInput.addEventListener("input", () => {
        const val = gifUrlInput.value.trim();
        currentGifUrl = val;
        pendingUploadedGifUrl = null;
        updatePreview(val);
      });

      gifFileInput.addEventListener("change", async () => {
        const file = gifFileInput.files?.[0];
        if (!file) return;
        try {
          const savedIdbUrl = await saveCustomGif(file);
          pendingUploadedGifUrl = savedIdbUrl;
          currentGifUrl = savedIdbUrl;
          gifUrlInput.value = "";
          const resolved = await resolveMediaUrl(savedIdbUrl);
          updatePreview(resolved);
          ctx.showToast("GIF cargado correctamente.", "success");
        } catch (err) {
          ctx.showToast(err.message || "Error al cargar el archivo.", "error");
        }
      });

      modalEl.querySelector("#btn-clear-gif")?.addEventListener("click", () => {
        currentGifUrl = "";
        pendingUploadedGifUrl = null;
        gifUrlInput.value = "";
        gifFileInput.value = "";
        updatePreview("");
      });

      modalEl.querySelector("#btn-cancel-ex")?.addEventListener("click", async () => {
        if (pendingUploadedGifUrl) {
          await deleteCustomGif(pendingUploadedGifUrl);
        }
        ctx.closeModal();
      });

      form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const name = modalEl.querySelector("#ex-name").value.trim();
        const setsReps = modalEl.querySelector("#ex-sets-reps").value.trim();
        const muscle = modalEl.querySelector("#ex-muscle").value.trim();
        const restText = modalEl.querySelector("#ex-rest-text").value.trim();
        const restSeconds = Math.max(0, Number(modalEl.querySelector("#ex-rest-sec").value) || 0);
        const hasWeight = modalEl.querySelector("#ex-has-weight").checked;
        const notes = modalEl.querySelector("#ex-notes").value.trim();

        if (!name || !setsReps) {
          ctx.showToast("Completá al menos el nombre y las series x reps.", "error");
          return;
        }

        const finalGifUrl = pendingUploadedGifUrl || gifUrlInput.value.trim() || (currentGifUrl.startsWith("idb://") ? currentGifUrl : "");

        const freshRoutine = getRoutine();
        const list = freshRoutine.days[dayId].exercises;

        if (isEdit) {
          const idx = list.findIndex((item) => item.id === exercise.id);
          if (idx !== -1) {
            const oldGif = list[idx].gifUrl;
            list[idx] = {
              ...list[idx],
              name,
              setsReps,
              muscle,
              restText: restText || (restSeconds > 0 ? `${restSeconds} s` : ""),
              restSeconds,
              hasWeight,
              notes,
              gifUrl: finalGifUrl
            };
            if (oldGif && oldGif !== finalGifUrl && oldGif.startsWith("idb://") && !isGifUsedElsewhere(freshRoutine, oldGif, exercise.id)) {
              await deleteCustomGif(oldGif);
            }
          }
        } else {
          list.push({
            id: generateExerciseId(dayId),
            name,
            setsReps,
            muscle,
            restText: restText || (restSeconds > 0 ? `${restSeconds} s` : ""),
            restSeconds,
            hasWeight,
            notes,
            gifUrl: finalGifUrl
          });
        }

        await saveRoutine(freshRoutine);
        ctx.closeModal();
        ctx.showToast(isEdit ? "Ejercicio actualizado." : "Ejercicio agregado a la rutina.", "success");
        onSaved();
      });
    }
  });
}

// =========================================================
// MODAL: EDITAR ENCABEZADO DEL DÍA (TÍTULO, CALENTAMIENTO, CIERRE)
// =========================================================

function openDayInfoModal({ dayId, dayData, ctx, onSaved }) {
  ctx.openModal({
    title: `Editar ${dayData.shortLabel} (${dayData.dayName})`,
    contentHtml: `
      <form id="editor-day-form">
        <div class="form-group">
          <label class="form-label" for="day-title-input">Enfoque / Título del día *</label>
          <input
            type="text"
            id="day-title-input"
            class="form-input"
            value="${escapeHtml(dayData.title || "")}"
            required
          />
        </div>

        <div class="form-group">
          <label class="form-label" for="day-duration-input">Duración estimada</label>
          <input
            type="text"
            id="day-duration-input"
            class="form-input"
            placeholder="Ej: ~90 min"
            value="${escapeHtml(dayData.duration || "")}"
          />
        </div>

        <div class="form-group">
          <label class="form-label" for="day-warmup-input">Calentamiento</label>
          <textarea id="day-warmup-input" class="form-textarea">${escapeHtml(dayData.warmup || "")}</textarea>
        </div>

        <div class="form-group">
          <label class="form-label" for="day-cooldown-input">Cierre (Cardio + Estiramientos)</label>
          <textarea id="day-cooldown-input" class="form-textarea">${escapeHtml(dayData.cooldown || "")}</textarea>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" id="btn-cancel-day">Cancelar</button>
          <button type="submit" class="btn btn-primary">💾 Guardar día</button>
        </div>
      </form>
    `,
    onMount: (modalEl) => {
      modalEl.querySelector("#btn-cancel-day")?.addEventListener("click", () => ctx.closeModal());

      modalEl.querySelector("#editor-day-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const title = modalEl.querySelector("#day-title-input").value.trim();
        if (!title) return;

        const freshRoutine = getRoutine();
        freshRoutine.days[dayId] = {
          ...freshRoutine.days[dayId],
          title,
          duration: modalEl.querySelector("#day-duration-input").value.trim() || "~90 min",
          warmup: modalEl.querySelector("#day-warmup-input").value.trim(),
          cooldown: modalEl.querySelector("#day-cooldown-input").value.trim()
        };

        await saveRoutine(freshRoutine);
        ctx.closeModal();
        ctx.showToast("Información del día actualizada.", "success");
        onSaved();
      });
    }
  });
}

// =========================================================
// MODAL: CONFIRMAR ELIMINACIÓN DE EJERCICIO
// =========================================================

function openDeleteConfirmModal({ dayId, exercise, ctx, onDeleted }) {
  ctx.openModal({
    title: "Eliminar ejercicio",
    contentHtml: `
      <p style="margin-top:0;">
        ¿Querés sacar <strong>${escapeHtml(exercise.name)}</strong> de este día?
      </p>
      <p class="form-hint" style="margin-bottom:16px;">
        Tus pesos guardados en días anteriores seguirán intactos en el historial de Estadísticas.
      </p>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" id="btn-cancel-del">Cancelar</button>
        <button type="button" class="btn btn-danger" id="btn-confirm-del">🗑️ Sí, eliminar</button>
      </div>
    `,
    onMount: (modalEl) => {
      modalEl.querySelector("#btn-cancel-del")?.addEventListener("click", () => ctx.closeModal());
      modalEl.querySelector("#btn-confirm-del")?.addEventListener("click", async () => {
        const freshRoutine = getRoutine();
        const day = freshRoutine.days[dayId];
        day.exercises = day.exercises.filter((item) => item.id !== exercise.id);

        if (
          exercise.gifUrl &&
          exercise.gifUrl.startsWith("idb://") &&
          !isGifUsedElsewhere(freshRoutine, exercise.gifUrl, exercise.id)
        ) {
          await deleteCustomGif(exercise.gifUrl);
        }

        await saveRoutine(freshRoutine);
        ctx.closeModal();
        ctx.showToast("Ejercicio eliminado de la rutina.", "info");
        onDeleted();
      });
    }
  });
}
