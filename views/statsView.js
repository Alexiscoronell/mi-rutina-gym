// =========================================================
// VISTA "ESTADÍSTICAS"
// - Resumen semanal (días entrenados esta semana, sesiones totales, energía promedio)
// - Gráfico de evolución de peso en kg por ejercicio (Chart.js)
// - Historial completo por fecha: tocás cualquier día y ves cada ejercicio y peso
// =========================================================

import { getAllLogs, getRoutine, formatDateKey } from "../storage.js";

let selectedExerciseId = null;
let progressChartInstance = null;

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function parseLocalDate(dateKey) {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatReadableDate(dateKey) {
  const d = parseLocalDate(dateKey);
  const text = new Intl.DateTimeFormat("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(d);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatChartDate(dateKey) {
  const [, m, d] = dateKey.split("-");
  return `${d}/${m}`;
}

function getStartOfCurrentWeekKey() {
  const now = new Date();
  const day = now.getDay(); // 0=Dom, 1=Lun ... 6=Sáb
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
  return formatDateKey(monday);
}

function getCompletedSessions(logs) {
  return Object.entries(logs || {})
    .map(([dateKey, dayLog]) => {
      const doneExercises = Object.values(dayLog?.exercises || {}).filter((e) => e.completed);
      return {
        dateKey,
        dayLog,
        doneExercises
      };
    })
    .filter(
      (item) =>
        item.doneExercises.length > 0 ||
        item.dayLog?.warmupDone ||
        item.dayLog?.cooldownDone ||
        item.dayLog?.energy != null
    )
    .sort((a, b) => (a.dateKey < b.dateKey ? 1 : -1));
}

function buildExerciseCatalog(routine, sessions) {
  const map = new Map();

  // 1) Ejercicios actuales de la rutina
  for (const day of Object.values(routine.days || {})) {
    for (const ex of day.exercises || []) {
      map.set(ex.id, {
        id: ex.id,
        name: ex.name,
        dayLabel: day.shortLabel,
        records: []
      });
    }
  }

  // 2) Historial registrado (en orden cronológico ascendente para el gráfico)
  const chronological = [...sessions].reverse();
  for (const session of chronological) {
    for (const entry of session.doneExercises) {
      if (!map.has(entry.exerciseId)) {
        map.set(entry.exerciseId, {
          id: entry.exerciseId,
          name: entry.exerciseName || "Ejercicio eliminado",
          dayLabel: "Historial",
          records: []
        });
      }
      const item = map.get(entry.exerciseId);
      if (!entry.noWeight && entry.weight !== null && entry.weight !== undefined && !Number.isNaN(Number(entry.weight))) {
        item.records.push({
          date: session.dateKey,
          weight: Number(entry.weight),
          setsRepsDone: entry.setsRepsDone || "",
          notes: entry.notes || ""
        });
      }
    }
  }

  // Ordenar: primero los que ya tienen registros de peso, luego el resto
  return Array.from(map.values()).sort((a, b) => {
    if (b.records.length !== a.records.length) {
      return b.records.length - a.records.length;
    }
    return a.name.localeCompare(b.name);
  });
}

export async function renderStatsView(container, ctx) {
  const logs = getAllLogs();
  const routine = getRoutine();
  const sessions = getCompletedSessions(logs);

  // =========================================================
  // 1) KPIs SEMANALES Y GENERALES
  // =========================================================
  const mondayKey = getStartOfCurrentWeekKey();
  const thisWeekCount = sessions.filter(
    (s) => s.dateKey >= mondayKey && s.doneExercises.length > 0
  ).length;

  const totalSessions = sessions.filter((s) => s.doneExercises.length > 0).length;

  const energyValues = sessions
    .map((s) => s.dayLog?.energy)
    .filter((v) => typeof v === "number" && v >= 1 && v <= 5);

  const avgEnergy =
    energyValues.length > 0
      ? (energyValues.reduce((acc, n) => acc + n, 0) / energyValues.length).toFixed(1)
      : "-";

  const kpiHtml = `
    <section class="kpi-grid">
      <div class="kpi-card">
        <span class="kpi-value">${thisWeekCount}</span>
        <span class="kpi-label">Días esta semana</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-value">${totalSessions}</span>
        <span class="kpi-label">Sesiones totales</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-value">${avgEnergy}${avgEnergy !== "-" ? "/5" : ""}</span>
        <span class="kpi-label">Energía promedio</span>
      </div>
    </section>
  `;

  // =========================================================
  // 2) PROGRESO POR EJERCICIO (GRÁFICO CHART.JS)
  // =========================================================
  const catalog = buildExerciseCatalog(routine, sessions);

  if (!selectedExerciseId || !catalog.some((c) => c.id === selectedExerciseId)) {
    selectedExerciseId = catalog[0]?.id || null;
  }

  const activeExercise = catalog.find((c) => c.id === selectedExerciseId) || null;
  const records = activeExercise?.records || [];
  const maxWeight = records.length > 0 ? Math.max(...records.map((r) => r.weight)) : null;
  const lastWeight = records.length > 0 ? records[records.length - 1].weight : null;

  const chartCardHtml = `
    <section class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
        <h3 style="margin:0; font-size:1rem;">📈 Evolución de peso (kg)</h3>
        ${
          maxWeight !== null
            ? `<span class="badge success">🏆 Máx: ${maxWeight} kg</span>`
            : ""
        }
      </div>

      <div class="form-group" style="margin-bottom:10px;">
        <label class="form-label" for="stats-exercise-select">Elegí un ejercicio</label>
        <select id="stats-exercise-select" class="form-select">
          ${catalog
            .map(
              (item) => `
                <option value="${escapeHtml(item.id)}" ${item.id === selectedExerciseId ? "selected" : ""}>
                  ${escapeHtml(item.name)} ${item.records.length > 0 ? `(${item.records.length} reg.)` : ""}
                </option>
              `
            )
            .join("")}
        </select>
      </div>

      ${
        records.length > 0
          ? `
            <div class="exercise-badges" style="margin-bottom:8px;">
              <span class="badge accent">Último: ${lastWeight} kg</span>
              <span class="badge">Registros: ${records.length}</span>
            </div>
            <div class="chart-container">
              <canvas id="weight-progress-chart"></canvas>
            </div>
          `
          : `
            <div class="empty-state" style="padding:24px 12px;">
              <div class="empty-state-icon" style="font-size:1.8rem;">📊</div>
              <p style="margin:0; font-size:0.86rem;">
                Todavía no cargaste pesos para este ejercicio. Cuando lo tildes en <strong>Hoy</strong>, el gráfico aparecerá acá automáticamente.
              </p>
            </div>
          `
      }
    </section>
  `;

  // =========================================================
  // 3) HISTORIAL POR FECHA
  // =========================================================
  const historyListHtml =
    sessions.length === 0
      ? `
        <div class="card empty-state">
          <div class="empty-state-icon">🗓️</div>
          <p>Todavía no tenés días registrados. Empezá tildando tus ejercicios en la pestaña <strong>Hoy</strong>.</p>
        </div>
      `
      : sessions
          .map((session) => {
            const { dateKey, dayLog, doneExercises } = session;
            const totalWeightEntries = doneExercises.filter(
              (e) => !e.noWeight && e.weight !== null && e.weight !== undefined
            ).length;

            return `
              <button type="button" class="history-item" data-history-date="${escapeHtml(dateKey)}">
                <div>
                  <div class="history-date">${escapeHtml(formatReadableDate(dateKey))}</div>
                  <div class="history-title">${escapeHtml(dayLog.dayTitle || "Entrenamiento")}</div>
                  <div class="history-meta">
                    ✅ ${doneExercises.length} ejercicio${doneExercises.length === 1 ? "" : "s"}
                    ${totalWeightEntries > 0 ? ` • 🏋️ ${totalWeightEntries} con peso` : ""}
                    ${dayLog.energy ? ` • ⚡ Energía ${dayLog.energy}/5` : ""}
                  </div>
                </div>
                <span style="color:var(--text-muted); font-size:1.1rem;">›</span>
              </button>
            `;
          })
          .join("");

  container.innerHTML = `
    ${kpiHtml}
    ${chartCardHtml}
    <div class="section-heading">
      <h3>Historial por fecha (${sessions.length})</h3>
      <span style="font-size:0.75rem; color:var(--text-muted);">Tocá un día para ver detalle</span>
    </div>
    <section>
      ${historyListHtml}
    </section>
  `;

  // =========================================================
  // RENDER DEL GRÁFICO CHART.JS
  // =========================================================
  if (records.length > 0) {
    renderWeightChart(container.querySelector("#weight-progress-chart"), records, activeExercise.name);
  } else if (progressChartInstance) {
    progressChartInstance.destroy();
    progressChartInstance = null;
  }

  // Eventos
  container.querySelector("#stats-exercise-select")?.addEventListener("change", (e) => {
    selectedExerciseId = e.target.value;
    renderStatsView(container, ctx);
  });

  container.querySelectorAll("[data-history-date]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dateKey = btn.dataset.historyDate;
      const session = sessions.find((s) => s.dateKey === dateKey);
      if (session) openHistoryDetailModal(session, ctx);
    });
  });
}

function renderWeightChart(canvasEl, records, exerciseName) {
  if (!canvasEl) return;

  if (progressChartInstance) {
    progressChartInstance.destroy();
    progressChartInstance = null;
  }

  if (typeof window.Chart === "undefined") {
    canvasEl.parentElement.innerHTML = `
      <div class="empty-state" style="padding:20px;">
        <p style="margin:0; font-size:0.84rem;">El gráfico necesita conexión para cargar Chart.js por primera vez.</p>
      </div>
    `;
    return;
  }

  const styles = getComputedStyle(document.documentElement);
  const accent = styles.getPropertyValue("--accent").trim() || "#3b82f6";
  const textSecondary = styles.getPropertyValue("--text-secondary").trim() || "#a1aab8";
  const borderSubtle = styles.getPropertyValue("--border-subtle").trim() || "#252b36";

  const labels = records.map((r) => formatChartDate(r.date));
  const dataPoints = records.map((r) => r.weight);

  progressChartInstance = new window.Chart(canvasEl, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: `${exerciseName} (kg)`,
          data: dataPoints,
          borderColor: accent,
          backgroundColor: accent + "28",
          borderWidth: 3,
          pointRadius: 5,
          pointHoverRadius: 7,
          pointBackgroundColor: accent,
          tension: 0.25,
          fill: true
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (context) => {
              const rec = records[context.dataIndex];
              const base = ` ${rec.weight} kg`;
              return rec.setsRepsDone ? `${base} (${rec.setsRepsDone})` : base;
            }
          }
        }
      },
      scales: {
        x: {
          ticks: { color: textSecondary },
          grid: { color: borderSubtle }
        },
        y: {
          beginAtZero: false,
          ticks: {
            color: textSecondary,
            callback: (val) => `${val} kg`
          },
          grid: { color: borderSubtle }
        }
      }
    }
  });
}

// =========================================================
// MODAL: DETALLE COMPLETO DE UN DÍA ENTRENADO
// =========================================================

function openHistoryDetailModal(session, ctx) {
  const { dateKey, dayLog, doneExercises } = session;

  const rowsHtml =
    doneExercises.length === 0
      ? `<p class="form-hint">No hubo ejercicios tildados en esta fecha.</p>`
      : doneExercises
          .map((ex) => {
            const weightBadge = ex.noWeight
              ? `<span class="badge">Sin peso</span>`
              : ex.weight !== null && ex.weight !== undefined
              ? `<span class="badge success">🏋️ ${ex.weight} kg</span>`
              : `<span class="badge">Hecho</span>`;

            return `
              <div class="history-detail-row">
                <div style="min-width:0; flex:1;">
                  <div style="font-weight:700; font-size:0.92rem;">${escapeHtml(ex.exerciseName)}</div>
                  <div style="font-size:0.78rem; color:var(--text-secondary);">
                    ${escapeHtml(ex.setsRepsDone || "")}
                    ${ex.notes ? ` • “${escapeHtml(ex.notes)}”` : ""}
                  </div>
                </div>
                ${weightBadge}
              </div>
            `;
          })
          .join("");

  ctx.openModal({
    title: formatReadableDate(dateKey),
    contentHtml: `
      <div style="margin-bottom:12px;">
        <span class="day-badge">${escapeHtml(dayLog.dayName || "Sesión")}</span>
        <h3 style="margin:6px 0 4px; font-size:1.05rem;">${escapeHtml(dayLog.dayTitle || "Entrenamiento")}</h3>
        <div class="exercise-badges" style="margin-top:8px;">
          ${dayLog.energy ? `<span class="badge warning">⚡ Energía: ${dayLog.energy}/5</span>` : ""}
          ${dayLog.warmupDone ? `<span class="badge success">🔥 Calentamiento OK</span>` : ""}
          ${dayLog.cooldownDone ? `<span class="badge success">🏁 Cierre OK</span>` : ""}
        </div>
      </div>

      <div style="border-top:1px solid var(--border-subtle); padding-top:6px;">
        ${rowsHtml}
      </div>

      <div class="modal-actions">
        <button type="button" class="btn btn-primary btn-block" id="btn-close-history">Cerrar</button>
      </div>
    `,
    onMount: (modalEl) => {
      modalEl.querySelector("#btn-close-history")?.addEventListener("click", () => ctx.closeModal());
    }
  });
}
