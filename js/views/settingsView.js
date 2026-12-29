// =========================================================
// VISTA "AJUSTES"
// - Estado de Firebase y login / logout con Google
// - Botón manual de sincronización con la nube
// - Selector de Modo Oscuro / Modo Claro
// - Exportar e Importar Backup completo (.json)
// - Restablecer rutina original del PDF (sin borrar tu historial)
// =========================================================

import { isFirebaseConfigured } from "../firebaseConfig.js";
import {
  getTheme,
  getSyncStatus,
  syncWithCloud,
  exportBackupJSON,
  importBackupJSON,
  resetRoutineToDefault,
  getTodayDateKey
} from "../storage.js";

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function renderSettingsView(container, ctx) {
  const { user } = ctx.getState();
  const firebaseReady = isFirebaseConfigured();
  const syncStatus = getSyncStatus();
  const currentTheme = getTheme();

  let statusBadgeHtml = `<span class="badge">⚪ Modo Local</span>`;
  if (user && syncStatus === "online") {
    statusBadgeHtml = `<span class="badge success">🟢 Conectado a Firebase</span>`;
  } else if (user && syncStatus === "syncing") {
    statusBadgeHtml = `<span class="badge warning">🟡 Sincronizando...</span>`;
  } else if (user) {
    statusBadgeHtml = `<span class="badge warning">🟠 Sin conexión (guardando local)</span>`;
  }

  // Bloque Firebase / Cuenta
  let accountBodyHtml = "";
  if (!firebaseReady) {
    accountBodyHtml = `
      <p class="settings-desc" style="margin-bottom:10px;">
        La app está funcionando en <strong>Modo Local</strong>. Para sincronizar tu celular y PC con la nube, pegá tus credenciales en <code>js/firebaseConfig.js</code> (te doy el paso a paso en el Paso 4).
      </p>
    `;
  } else if (!user) {
    accountBodyHtml = `
      <p class="settings-desc" style="margin-bottom:12px;">
        Iniciá sesión con tu cuenta de Google para respaldar automáticamente tus rutinas y pesos en Firebase Firestore.
      </p>
      <button type="button" class="btn btn-primary btn-block" id="btn-google-login">
        🔐 Iniciar sesión con Google
      </button>
    `;
  } else {
    accountBodyHtml = `
      <div style="margin-bottom:12px;">
        <div style="font-weight:700; font-size:0.95rem;">${escapeHtml(user.displayName || "Usuario Google")}</div>
        <div style="font-size:0.8rem; color:var(--text-secondary);">${escapeHtml(user.email || "")}</div>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button type="button" class="btn btn-secondary" id="btn-sync-now" style="flex:1;">
          🔄 Sincronizar ahora
        </button>
        <button type="button" class="btn btn-danger" id="btn-google-logout">
          Cerrar sesión
        </button>
      </div>
    `;
  }

  container.innerHTML = `
    <!-- 1. SINCRONIZACIÓN FIREBASE -->
    <section class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
        <h3 style="margin:0; font-size:1rem;">☁️ Nube y Sincronización</h3>
        ${statusBadgeHtml}
      </div>
      ${accountBodyHtml}
    </section>

    <!-- 2. APARIENCIA -->
    <section class="card">
      <h3 style="margin:0 0 10px; font-size:1rem;">🎨 Apariencia</h3>
      <div class="settings-row">
        <div>
          <p class="settings-title">Tema de la aplicación</p>
          <p class="settings-desc">Elegí entre Modo Oscuro (ideal para el gym) o Modo Claro.</p>
        </div>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px;">
        <button
          type="button"
          class="btn ${currentTheme === "dark" ? "btn-primary" : "btn-secondary"}"
          data-set-theme="dark"
        >
          🌙 Modo Oscuro
        </button>
        <button
          type="button"
          class="btn ${currentTheme === "light" ? "btn-primary" : "btn-secondary"}"
          data-set-theme="light"
        >
          ☀️ Modo Claro
        </button>
      </div>
    </section>

    <!-- 3. BACKUP JSON -->
    <section class="card">
      <h3 style="margin:0 0 6px; font-size:1rem;">💾 Respaldo manual (JSON)</h3>
      <p class="settings-desc" style="margin-bottom:12px;">
        Descargá un archivo con toda tu rutina y tu historial de pesos para guardarlo en Drive o pasarlo a otro dispositivo.
      </p>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <button type="button" class="btn btn-secondary" id="btn-export-json">
          ⬇️ Exportar JSON
        </button>
        <button type="button" class="btn btn-secondary" id="btn-import-json">
          ⬆️ Importar JSON
        </button>
      </div>
      <input type="file" id="import-json-input" accept=".json,application/json" class="hidden" />
    </section>

    <!-- 4. RESTABLECER RUTINA DEL PDF -->
    <section class="card">
      <h3 style="margin:0 0 6px; font-size:1rem;">♻️ Rutina original del PDF</h3>
      <p class="settings-desc" style="margin-bottom:12px;">
        Si modificaste los días y querés volver exactamente a los 6 días originales de tu PDF, podés restablecerla acá. <strong>No borra tu historial de pesos.</strong>
      </p>
      <button type="button" class="btn btn-danger btn-block" id="btn-reset-routine">
        Restablecer rutina original del PDF
      </button>
    </section>
  `;

  // =========================================================
  // EVENTOS
  // =========================================================

  container.querySelector("#btn-google-login")?.addEventListener("click", () => {
    ctx.handleGoogleSignIn();
  });

  container.querySelector("#btn-google-logout")?.addEventListener("click", () => {
    ctx.handleSignOut();
  });

  container.querySelector("#btn-sync-now")?.addEventListener("click", async () => {
    const ok = await syncWithCloud();
    if (ok) {
      ctx.showToast("Datos sincronizados con Firebase.", "success");
      ctx.rerender();
    } else {
      ctx.showToast("No se pudo sincronizar. Revisá tu conexión.", "error");
    }
  });

  // Selector de tema
  container.querySelectorAll("[data-set-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ctx.applyTheme(btn.dataset.setTheme);
      renderSettingsView(container, ctx);
    });
  });

  // Exportar backup JSON
  container.querySelector("#btn-export-json")?.addEventListener("click", () => {
    try {
      const jsonText = exportBackupJSON();
      const blob = new Blob([jsonText], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `gymtrack-backup-${getTodayDateKey()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      ctx.showToast("Backup descargado correctamente.", "success");
    } catch (err) {
      console.error(err);
      ctx.showToast("Error al exportar el backup.", "error");
    }
  });

  // Importar backup JSON
  const importInput = container.querySelector("#import-json-input");
  container.querySelector("#btn-import-json")?.addEventListener("click", () => {
    importInput?.click();
  });

  importInput?.addEventListener("change", async () => {
    const file = importInput.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      await importBackupJSON(text);
      ctx.applyTheme(getTheme());
      ctx.showToast("Backup restaurado con éxito.", "success");
      ctx.rerender();
    } catch (err) {
      ctx.showToast(err.message || "No se pudo importar el archivo.", "error");
    } finally {
      importInput.value = "";
    }
  });

  // Restablecer rutina del PDF con confirmación
  container.querySelector("#btn-reset-routine")?.addEventListener("click", () => {
    ctx.openModal({
      title: "Restablecer rutina del PDF",
      contentHtml: `
        <p style="margin-top:0;">
          ¿Seguro que querés volver a cargar los <strong>6 días originales del PDF</strong>?
        </p>
        <p class="form-hint" style="margin-bottom:16px;">
          Esto reemplazará los cambios que hayas hecho en el editor de rutinas, pero <strong>mantendrá intacto todo tu historial de entrenamientos y pesos</strong>.
        </p>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" id="btn-cancel-reset">Cancelar</button>
          <button type="button" class="btn btn-danger" id="btn-confirm-reset">♻️ Sí, restablecer</button>
        </div>
      `,
      onMount: (modalEl) => {
        modalEl.querySelector("#btn-cancel-reset")?.addEventListener("click", () => ctx.closeModal());
        modalEl.querySelector("#btn-confirm-reset")?.addEventListener("click", async () => {
          await resetRoutineToDefault();
          ctx.closeModal();
          ctx.showToast("Rutina original del PDF restablecida.", "success");
          ctx.rerender();
        });
      }
    });
  });
}
