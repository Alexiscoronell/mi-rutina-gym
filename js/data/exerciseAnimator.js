// =========================================================
// MOTOR DE ANIMACIONES EN MOVIMIENTO (SVG + CSS KEYFRAMES)
// - Funciona 100% offline en el gimnasio sin archivos externos
// - Detecta automáticamente el tipo de ejercicio (incluso si agregás nuevos)
// - Marca en rojo/coral el grupo muscular activo
// - Genera enlaces directos a GIFs animados en Google y videos en YouTube
// =========================================================

export function getSearchLinks(exercise) {
  const cleanName = (exercise?.name || "ejercicio gimnasio")
    .replace(/\(.*?\)/g, "")
    .replace(/Core:|Cardio parte \d:|Superserie:/gi, "")
    .trim();

  return {
    googleGifUrl: `https://www.google.com/search?tbm=isch&tbs=itp:animated&q=${encodeURIComponent(
      `${cleanName} ejercicio gif`
    )}`,
    youtubeUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(
      `como hacer ${cleanName} tecnica gimnasio`
    )}`
  };
}

function detectMovementType(exercise) {
  const id = (exercise?.id || "").toLowerCase();
  const text = `${exercise?.name || ""} ${exercise?.muscle || ""}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (text.includes("pared") || text.includes("wall sit")) return "wallSit";
  if (text.includes("prensa")) return "legPress";
  if (text.includes("extension de cuadriceps")) return "legExt";
  if (text.includes("abductor") || text.includes("aductor")) return "abductor";
  if (text.includes("gemelo")) return "calf";
  if (text.includes("hip thrust") || text.includes("puente")) return "hipThrust";
  if (text.includes("peso muerto") || text.includes("rumano")) return "rdl";
  if (text.includes("curl femoral") || text.includes("femoral")) return "legCurl";
  if (text.includes("patada") && text.includes("gluteo")) return "kickback";
  if (text.includes("sentadilla") || text.includes("zancada") || text.includes("bulgara") || text.includes("cajon")) return "squat";

  if (text.includes("pec deck") || text.includes("apertura")) return "fly";
  if (text.includes("press militar") || text.includes("press de hombros")) return "shoulderPress";
  if (text.includes("vuelos laterales")) return "lateralRaise";
  if (text.includes("press")) return "chestPress";
  if (text.includes("fondo")) return "dips";
  if (text.includes("triceps") && text.includes("cabeza")) return "tricepOverhead";
  if (text.includes("triceps")) return "tricepPushdown";

  if (text.includes("jalon") || text.includes("pullover")) return "pulldown";
  if (text.includes("remo") || text.includes("face pull")) return "row";
  if (text.includes("curl") || text.includes("biceps") || text.includes("martillo")) return "bicepCurl";

  if (text.includes("plancha")) return "plank";
  if (text.includes("dead bug") || text.includes("crunch") || text.includes("elevaciones") || text.includes("bird-dog") || text.includes("core")) return "core";
  if (text.includes("caminata") || text.includes("cinta") || text.includes("eliptica") || text.includes("bici") || text.includes("cardio")) return "cardio";
  if (text.includes("movilidad") || text.includes("estiramiento")) return "stretch";

  if (id.startsWith("d1") || id.startsWith("d4")) return "squat";
  if (id.startsWith("d2")) return "chestPress";
  if (id.startsWith("d3")) return "row";
  return "generic";
}

function wrapSvg(css, content, cueLabel) {
  return `
    <div style="width:100%; display:flex; flex-direction:column; align-items:center; padding:8px 10px 12px;">
      <svg viewBox="0 0 280 185" width="100%" height="185" style="max-width:310px;" aria-hidden="true">
        <style>
          .gym-floor { stroke: var(--border-strong); stroke-width: 2.5; stroke-linecap: round; }
          .gym-equip { fill: none; stroke: var(--text-muted); stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
          .gym-equip-fill { fill: var(--bg-elevated); stroke: var(--text-muted); stroke-width: 2.5; }
          .gym-body { fill: none; stroke: var(--text-primary); stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
          .gym-head { fill: var(--bg-surface); stroke: var(--text-primary); stroke-width: 4; }
          .gym-muscle { fill: none; stroke: #f43f5e; stroke-width: 7.5; stroke-linecap: round; stroke-linejoin: round; animation: musclePulse 1.8s ease-in-out infinite; }
          .gym-weight { fill: var(--accent); stroke: var(--accent); stroke-width: 2; }
          .gym-bar { stroke: var(--accent); stroke-width: 4; stroke-linecap: round; }
          .gym-arrow { fill: none; stroke: var(--accent); stroke-width: 2.5; stroke-linecap: round; stroke-dasharray: 4 4; opacity: 0.75; }
          @keyframes musclePulse {
            0%, 100% { opacity: 0.55; }
            50% { opacity: 1; }
          }
          ${css}
        </style>
        ${content}
      </svg>
      <span style="font-size:0.78rem; font-weight:700; color:var(--accent); margin-top:4px; text-align:center;">
        ${cueLabel}
      </span>
    </div>
  `;
}

const TEMPLATES = {
  squat: () =>
    wrapSvg(
      `
      .sq-upper { animation: sqDown 2.2s ease-in-out infinite; }
      @keyframes sqDown {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(34px); }
      }
      `,
      `
      <line x1="40" y1="162" x2="240" y2="162" class="gym-floor" />
      <!-- Piernas base -->
      <path d="M 118 160 L 122 126 M 162 160 L 158 126" class="gym-body" />
      <g class="sq-upper">
        <!-- Muslos (músculo activo) -->
        <path d="M 122 126 L 140 96 L 158 126" class="gym-muscle" />
        <!-- Torso y cabeza -->
        <line x1="140" y1="96" x2="140" y2="52" class="gym-body" />
        <circle cx="140" cy="36" r="12" class="gym-head" />
        <!-- Brazos sosteniendo mancuerna -->
        <path d="M 140 58 L 158 76 L 142 82" class="gym-body" />
        <rect x="136" y="75" width="22" height="10" rx="4" class="gym-weight" />
      </g>
      <path d="M 206 54 L 206 104" class="gym-arrow" />
      `,
      "↕️ Bajada controlada • Empujá firme con los talones"
    ),

  legPress: () =>
    wrapSvg(
      `
      .lp-sled { animation: lpMove 2.2s ease-in-out infinite; }
      @keyframes lpMove {
        0%, 100% { transform: translate(0px, 0px); }
        50% { transform: translate(28px, -22px); }
      }
      `,
      `
      <line x1="35" y1="162" x2="245" y2="162" class="gym-floor" />
      <!-- Asiento máquina -->
      <path d="M 62 110 L 104 148 L 126 148" class="gym-equip" />
      <line x1="150" y1="145" x2="225" y2="85" class="gym-equip" />
      <!-- Persona recostada -->
      <circle cx="72" cy="96" r="11" class="gym-head" />
      <line x1="80" y1="106" x2="112" y2="138" class="gym-body" />
      <g class="lp-sled">
        <path d="M 112 138 L 142 108 L 170 92" class="gym-muscle" />
        <line x1="168" y1="72" x2="184" y2="108" class="gym-bar" />
        <circle cx="188" cy="82" r="12" class="gym-weight" />
      </g>
      `,
      "↗️ Empujá sin bloquear del todo las rodillas"
    ),

  legExt: () =>
    wrapSvg(
      `
      .le-leg { transform-origin: 146px 110px; animation: leKick 2.2s ease-in-out infinite; }
      @keyframes leKick {
        0%, 100% { transform: rotate(0deg); }
        50% { transform: rotate(-68deg); }
      }
      `,
      `
      <line x1="40" y1="162" x2="240" y2="162" class="gym-floor" />
      <!-- Banco -->
      <path d="M 90 66 L 90 116 L 150 116 M 102 116 L 102 160 M 142 116 L 142 160" class="gym-equip" />
      <!-- Persona -->
      <circle cx="105" cy="58" r="11" class="gym-head" />
      <line x1="105" y1="70" x2="105" y2="110" class="gym-body" />
      <line x1="105" y1="110" x2="146" y2="110" class="gym-muscle" />
      <g class="le-leg">
        <line x1="146" y1="110" x2="146" y2="152" class="gym-body" />
        <circle cx="152" cy="144" r="7" class="gym-weight" />
      </g>
      `,
      "↗️ Extendé y sostené 1 segundo apretando cuádriceps"
    ),

  abductor: () =>
    wrapSvg(
      `
      .ab-left { transform-origin: 140px 105px; animation: abOpenL 2.2s ease-in-out infinite; }
      .ab-right { transform-origin: 140px 105px; animation: abOpenR 2.2s ease-in-out infinite; }
      @keyframes abOpenL { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(28deg); } }
      @keyframes abOpenR { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-28deg); } }
      `,
      `
      <line x1="45" y1="162" x2="235" y2="162" class="gym-floor" />
      <rect x="108" y="45" width="64" height="72" rx="10" class="gym-equip-fill" />
      <circle cx="140" cy="40" r="11" class="gym-head" />
      <line x1="140" y1="52" x2="140" y2="105" class="gym-body" />
      <g class="ab-left">
        <line x1="140" y1="105" x2="120" y2="152" class="gym-muscle" />
        <rect x="112" y="128" width="10" height="18" rx="4" class="gym-weight" />
      </g>
      <g class="ab-right">
        <line x1="140" y1="105" x2="160" y2="152" class="gym-muscle" />
        <rect x="158" y="128" width="10" height="18" rx="4" class="gym-weight" />
      </g>
      `,
      "↔️ Abrí y cerrá controlado, sin rebotar"
    ),

  calf: () =>
    wrapSvg(
      `
      .cf-body { animation: cfUp 1.8s ease-in-out infinite; }
      @keyframes cfUp {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-20px); }
      }
      `,
      `
      <line x1="40" y1="162" x2="240" y2="162" class="gym-floor" />
      <rect x="112" y="146" width="56" height="16" rx="4" class="gym-equip-fill" />
      <g class="cf-body">
        <circle cx="140" cy="36" r="11" class="gym-head" />
        <line x1="140" y1="48" x2="140" y2="104" class="gym-body" />
        <line x1="140" y1="104" x2="140" y2="146" class="gym-muscle" />
        <rect x="116" y="48" width="48" height="8" rx="4" class="gym-weight" />
      </g>
      <path d="M 190 95 L 190 140" class="gym-arrow" />
      `,
      "⬆️ Subí en puntas de pie y bajá lento con pausa"
    ),

  wallSit: () =>
    wrapSvg(
      ``,
      `
      <line x1="40" y1="162" x2="240" y2="162" class="gym-floor" />
      <!-- Pared -->
      <line x1="92" y1="24" x2="92" y2="162" class="gym-equip" />
      <circle cx="104" cy="54" r="11" class="gym-head" />
      <line x1="104" y1="66" x2="104" y2="112" class="gym-body" />
      <line x1="104" y1="112" x2="154" y2="112" class="gym-muscle" />
      <line x1="154" y1="112" x2="154" y2="160" class="gym-body" />
      <text x="174" y="114" fill="var(--accent)" font-size="13" font-weight="800">90°</text>
      `,
      "🧱 Espalda pegada a la pared • Sostené rodillas a 90°"
    ),

  chestPress: () =>
    wrapSvg(
      `
      .cp-arms { animation: cpPush 2s ease-in-out infinite; }
      @keyframes cpPush {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-30px); }
      }
      `,
      `
      <line x1="40" y1="162" x2="240" y2="162" class="gym-floor" />
      <!-- Banco -->
      <path d="M 76 126 L 196 126 M 92 126 L 92 160 M 180 126 L 180 160" class="gym-equip" />
      <!-- Cuerpo acostado -->
      <circle cx="92" cy="112" r="11" class="gym-head" />
      <line x1="104" y1="116" x2="176" y2="116" class="gym-body" />
      <line x1="176" y1="116" x2="206" y2="156" class="gym-body" />
      <line x1="112" y1="114" x2="142" y2="114" class="gym-muscle" />
      <!-- Brazos + pesa -->
      <g class="cp-arms">
        <line x1="126" y1="114" x2="126" y2="82" class="gym-body" />
        <rect x="104" y="72" width="44" height="12" rx="5" class="gym-weight" />
      </g>
      `,
      "⬆️ Empujá firme arriba • Bajá controlado al pecho"
    ),

  fly: () =>
    wrapSvg(
      `
      .fl-l { transform-origin: 140px 80px; animation: flLeft 2.2s ease-in-out infinite; }
      .fl-r { transform-origin: 140px 80px; animation: flRight 2.2s ease-in-out infinite; }
      @keyframes flLeft { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-42deg); } }
      @keyframes flRight { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(42deg); } }
      `,
      `
      <line x1="45" y1="162" x2="235" y2="162" class="gym-floor" />
      <rect x="116" y="48" width="48" height="84" rx="10" class="gym-equip-fill" />
      <circle cx="140" cy="40" r="11" class="gym-head" />
      <line x1="140" y1="52" x2="140" y2="120" class="gym-body" />
      <g class="fl-l">
        <path d="M 140 78 L 86 78 L 86 58" class="gym-muscle" />
        <circle cx="86" cy="54" r="6" class="gym-weight" />
      </g>
      <g class="fl-r">
        <path d="M 140 78 L 194 78 L 194 58" class="gym-muscle" />
        <circle cx="194" cy="54" r="6" class="gym-weight" />
      </g>
      `,
      "🤗 Juntá y abrí controlado con codos semiflexionados"
    ),

  shoulderPress: () =>
    wrapSvg(
      `
      .sp-arms { animation: spUp 2s ease-in-out infinite; }
      @keyframes spUp {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-30px); }
      }
      `,
      `
      <line x1="45" y1="162" x2="235" y2="162" class="gym-floor" />
      <rect x="120" y="76" width="40" height="84" rx="8" class="gym-equip-fill" />
      <circle cx="140" cy="62" r="12" class="gym-head" />
      <line x1="140" y1="76" x2="140" y2="132" class="gym-body" />
      <line x1="114" y1="84" x2="166" y2="84" class="gym-muscle" />
      <g class="sp-arms">
        <path d="M 114 84 L 102 68 M 166 84 L 178 68" class="gym-body" />
        <rect x="88" y="58" width="26" height="10" rx="4" class="gym-weight" />
        <rect x="166" y="58" width="26" height="10" rx="4" class="gym-weight" />
      </g>
      `,
      "⬆️ Empuje vertical controlado • Abdomen firme"
    ),

  lateralRaise: () =>
    wrapSvg(
      `
      .lr-l { transform-origin: 128px 66px; animation: lrL 2.2s ease-in-out infinite; }
      .lr-r { transform-origin: 152px 66px; animation: lrR 2.2s ease-in-out infinite; }
      @keyframes lrL { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(78deg); } }
      @keyframes lrR { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-78deg); } }
      `,
      `
      <line x1="45" y1="162" x2="235" y2="162" class="gym-floor" />
      <circle cx="140" cy="40" r="12" class="gym-head" />
      <line x1="140" y1="54" x2="140" y2="112" class="gym-body" />
      <path d="M 140 112 L 126 160 M 140 112 L 154 160" class="gym-body" />
      <g class="lr-l">
        <line x1="128" y1="66" x2="122" y2="112" class="gym-muscle" />
        <circle cx="122" cy="116" r="7" class="gym-weight" />
      </g>
      <g class="lr-r">
        <line x1="152" y1="66" x2="158" y2="112" class="gym-muscle" />
        <circle cx="158" cy="116" r="7" class="gym-weight" />
      </g>
      `,
      "🪽 Elevá hasta la altura de los hombros sin balancearte"
    ),

  tricepPushdown: () =>
    wrapSvg(
      `
      .tp-arm { transform-origin: 122px 86px; animation: tpDown 2s ease-in-out infinite; }
      @keyframes tpDown {
        0%, 100% { transform: rotate(-45deg); }
        50% { transform: rotate(28deg); }
      }
      `,
      `
      <line x1="40" y1="162" x2="240" y2="162" class="gym-floor" />
      <!-- Torre polea -->
      <path d="M 192 22 L 192 162 M 162 22 L 198 22" class="gym-equip" />
      <line x1="166" y1="24" x2="156" y2="86" class="gym-arrow" />
      <!-- Cuerpo -->
      <circle cx="114" cy="42" r="11" class="gym-head" />
      <line x1="114" y1="54" x2="114" y2="112" class="gym-body" />
      <path d="M 114 112 L 106 160 M 114 112 L 126 160" class="gym-body" />
      <line x1="114" y1="62" x2="122" y2="86" class="gym-muscle" />
      <g class="tp-arm">
        <line x1="122" y1="86" x2="158" y2="86" class="gym-body" />
        <circle cx="160" cy="86" r="6" class="gym-weight" />
      </g>
      `,
      "⬇️ Codos pegados a las costillas • Extendé abajo"
    ),

  tricepOverhead: () =>
    wrapSvg(
      `
      .to-arm { transform-origin: 140px 44px; animation: toExt 2s ease-in-out infinite; }
      @keyframes toExt {
        0%, 100% { transform: rotate(-110deg); }
        50% { transform: rotate(0deg); }
      }
      `,
      `
      <line x1="45" y1="162" x2="235" y2="162" class="gym-floor" />
      <circle cx="140" cy="60" r="11" class="gym-head" />
      <line x1="140" y1="72" x2="140" y2="122" class="gym-body" />
      <path d="M 140 122 L 130 160 M 140 122 L 152 160" class="gym-body" />
      <line x1="140" y1="74" x2="140" y2="44" class="gym-muscle" />
      <g class="to-arm">
        <line x1="140" y1="44" x2="140" y2="18" class="gym-body" />
        <rect x="128" y="10" width="24" height="10" rx="4" class="gym-weight" />
      </g>
      `,
      "⬆️ Codos apuntando arriba • Extendé sobre la cabeza"
    ),

  dips: () =>
    wrapSvg(
      `
      .dp-body { animation: dpMove 2s ease-in-out infinite; }
      @keyframes dpMove {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(22px); }
      }
      `,
      `
      <line x1="40" y1="162" x2="240" y2="162" class="gym-floor" />
      <rect x="64" y="102" width="52" height="58" rx="6" class="gym-equip-fill" />
      <g class="dp-body">
        <circle cx="136" cy="68" r="11" class="gym-head" />
        <line x1="136" y1="80" x2="136" y2="122" class="gym-body" />
        <path d="M 136 86 L 114 102" class="gym-muscle" />
        <path d="M 136 122 L 182 128 L 194 160" class="gym-body" />
      </g>
      `,
      "↕️ Bajá pegado al banco y empujá con tríceps"
    ),

  pulldown: () =>
    wrapSvg(
      `
      .pd-bar { animation: pdPull 2.2s ease-in-out infinite; }
      @keyframes pdPull {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(34px); }
      }
      `,
      `
      <line x1="40" y1="162" x2="240" y2="162" class="gym-floor" />
      <path d="M 140 16 L 140 36" class="gym-arrow" />
      <rect x="116" y="128" width="48" height="32" rx="6" class="gym-equip-fill" />
      <circle cx="140" cy="72" r="11" class="gym-head" />
      <line x1="140" y1="84" x2="140" y2="128" class="gym-muscle" />
      <g class="pd-bar">
        <line x1="92" y1="36" x2="188" y2="36" class="gym-bar" />
        <path d="M 140 88 L 106 38 M 140 88 L 174 38" class="gym-body" />
      </g>
      `,
      "⬇️ Llevá la barra al pecho alto apretando espalda"
    ),

  row: () =>
    wrapSvg(
      `
      .rw-pull { animation: rwMove 2.1s ease-in-out infinite; }
      @keyframes rwMove {
        0%, 100% { transform: translateX(0px); }
        50% { transform: translateX(-30px); }
      }
      `,
      `
      <line x1="40" y1="162" x2="240" y2="162" class="gym-floor" />
      <path d="M 206 32 L 206 162" class="gym-equip" />
      <rect x="92" y="120" width="46" height="40" rx="6" class="gym-equip-fill" />
      <circle cx="114" cy="58" r="11" class="gym-head" />
      <line x1="114" y1="70" x2="114" y2="120" class="gym-muscle" />
      <g class="rw-pull">
        <line x1="114" y1="84" x2="178" y2="84" class="gym-body" />
        <circle cx="182" cy="84" r="7" class="gym-weight" />
      </g>
      <line x1="184" y1="84" x2="206" y2="84" class="gym-arrow" />
      `,
      "⬅️ Tirá hacia atrás juntando escápulas"
    ),

  bicepCurl: () =>
    wrapSvg(
      `
      .bc-arm { transform-origin: 142px 92px; animation: bcUp 2s ease-in-out infinite; }
      @keyframes bcUp {
        0%, 100% { transform: rotate(70deg); }
        50% { transform: rotate(-48deg); }
      }
      `,
      `
      <line x1="45" y1="162" x2="235" y2="162" class="gym-floor" />
      <circle cx="134" cy="40" r="11" class="gym-head" />
      <line x1="134" y1="52" x2="134" y2="112" class="gym-body" />
      <path d="M 134 112 L 124 160 M 134 112 L 146 160" class="gym-body" />
      <line x1="134" y1="62" x2="142" y2="92" class="gym-muscle" />
      <g class="bc-arm">
        <line x1="142" y1="92" x2="176" y2="92" class="gym-body" />
        <circle cx="180" cy="92" r="8" class="gym-weight" />
      </g>
      `,
      "💪 Codos fijos al costado • Subí y bajá controlado"
    ),

  hipThrust: () =>
    wrapSvg(
      `
      .ht-hip { transform-origin: 96px 104px; animation: htUp 2.2s ease-in-out infinite; }
      @keyframes htUp {
        0%, 100% { transform: rotate(22deg); }
        50% { transform: rotate(-6deg); }
      }
      `,
      `
      <line x1="35" y1="162" x2="245" y2="162" class="gym-floor" />
      <!-- Banco -->
      <rect x="46" y="102" width="52" height="58" rx="6" class="gym-equip-fill" />
      <circle cx="78" cy="88" r="11" class="gym-head" />
      <g class="ht-hip">
        <line x1="94" y1="104" x2="152" y2="104" class="gym-muscle" />
        <circle cx="144" cy="98" r="11" class="gym-weight" />
        <line x1="152" y1="104" x2="196" y2="108" class="gym-body" />
      </g>
      <line x1="196" y1="112" x2="196" y2="160" class="gym-body" />
      `,
      "⬆️ Empujá cadera arriba y pausá 1s apretando glúteos"
    ),

  rdl: () =>
    wrapSvg(
      `
      .rdl-torso { transform-origin: 138px 104px; animation: rdlHinge 2.4s ease-in-out infinite; }
      @keyframes rdlHinge {
        0%, 100% { transform: rotate(0deg); }
        50% { transform: rotate(64deg); }
      }
      `,
      `
      <line x1="40" y1="162" x2="240" y2="162" class="gym-floor" />
      <line x1="138" y1="104" x2="132" y2="160" class="gym-muscle" />
      <g class="rdl-torso">
        <line x1="138" y1="104" x2="138" y2="54" class="gym-body" />
        <circle cx="138" cy="40" r="11" class="gym-head" />
        <line x1="138" y1="62" x2="154" y2="104" class="gym-body" />
        <rect x="146" y="102" width="18" height="10" rx="4" class="gym-weight" />
      </g>
      `,
      "↘️ Cadera hacia atrás • Espalda siempre recta"
    ),

  legCurl: () =>
    wrapSvg(
      `
      .lc-leg { transform-origin: 162px 108px; animation: lcCurl 2.2s ease-in-out infinite; }
      @keyframes lcCurl {
        0%, 100% { transform: rotate(0deg); }
        50% { transform: rotate(-78deg); }
      }
      `,
      `
      <line x1="35" y1="162" x2="245" y2="162" class="gym-floor" />
      <path d="M 62 114 L 166 114 M 80 114 L 80 160 M 152 114 L 152 160" class="gym-equip" />
      <circle cx="72" cy="98" r="11" class="gym-head" />
      <line x1="84" y1="106" x2="162" y2="108" class="gym-muscle" />
      <g class="lc-leg">
        <line x1="162" y1="108" x2="210" y2="108" class="gym-body" />
        <circle cx="204" cy="100" r="7" class="gym-weight" />
      </g>
      `,
      "↩️ Flexioná llevando talones al glúteo • Cadera fija"
    ),

  kickback: () =>
    wrapSvg(
      `
      .kb-leg { transform-origin: 132px 104px; animation: kbKick 2.2s ease-in-out infinite; }
      @keyframes kbKick {
        0%, 100% { transform: rotate(0deg); }
        50% { transform: rotate(48deg); }
      }
      `,
      `
      <line x1="40" y1="162" x2="240" y2="162" class="gym-floor" />
      <path d="M 86 24 L 86 162" class="gym-equip" />
      <circle cx="122" cy="54" r="11" class="gym-head" />
      <path d="M 122 66 L 132 104 L 132 160" class="gym-body" />
      <line x1="122" y1="74" x2="88" y2="74" class="gym-body" />
      <g class="kb-leg">
        <line x1="132" y1="104" x2="144" y2="156" class="gym-muscle" />
        <circle cx="144" cy="154" r="6" class="gym-weight" />
      </g>
      `,
      "↗️ Pateá atrás apretando glúteo • Sin arquear cintura"
    ),

  plank: () =>
    wrapSvg(
      `
      .pk-core { animation: pkBreath 2.4s ease-in-out infinite; }
      @keyframes pkBreath { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-2.5px); } }
      `,
      `
      <line x1="35" y1="154" x2="245" y2="154" class="gym-floor" />
      <g class="pk-core">
        <circle cx="72" cy="108" r="11" class="gym-head" />
        <path d="M 84 114 L 84 150 L 106 150" class="gym-body" />
        <line x1="84" y1="114" x2="162" y2="118" class="gym-muscle" />
        <line x1="162" y1="118" x2="216" y2="150" class="gym-body" />
      </g>
      `,
      "📏 Cuerpo alineado • Apretá abdomen y glúteos"
    ),

  core: () =>
    wrapSvg(
      `
      .cr-top { transform-origin: 138px 144px; animation: crCrunch 2s ease-in-out infinite; }
      @keyframes crCrunch {
        0%, 100% { transform: rotate(0deg); }
        50% { transform: rotate(28deg); }
      }
      `,
      `
      <line x1="35" y1="156" x2="245" y2="156" class="gym-floor" />
      <g class="cr-top">
        <circle cx="78" cy="136" r="11" class="gym-head" />
        <line x1="90" y1="142" x2="138" y2="144" class="gym-muscle" />
      </g>
      <path d="M 138 144 L 176 112 L 204 152" class="gym-body" />
      `,
      "🔥 Movimiento lento y controlado • Cuidá el cuello"
    ),

  cardio: () =>
    wrapSvg(
      `
      .cd-l1 { transform-origin: 140px 104px; animation: cdWalk1 1.1s ease-in-out infinite; }
      .cd-l2 { transform-origin: 140px 104px; animation: cdWalk2 1.1s ease-in-out infinite; }
      @keyframes cdWalk1 { 0%, 100% { transform: rotate(-22deg); } 50% { transform: rotate(22deg); } }
      @keyframes cdWalk2 { 0%, 100% { transform: rotate(22deg); } 50% { transform: rotate(-22deg); } }
      `,
      `
      <line x1="45" y1="166" x2="235" y2="142" class="gym-equip" />
      <circle cx="144" cy="42" r="11" class="gym-head" />
      <line x1="144" y1="54" x2="140" y2="104" class="gym-body" />
      <g class="cd-l1"><line x1="140" y1="104" x2="140" y2="150" class="gym-muscle" /></g>
      <g class="cd-l2"><line x1="140" y1="104" x2="140" y2="150" class="gym-body" /></g>
      `,
      "🏃 Ritmo sostenido • Respiración constante"
    ),

  stretch: () =>
    wrapSvg(
      `
      .st-reach { transform-origin: 120px 146px; animation: stMove 2.8s ease-in-out infinite; }
      @keyframes stMove {
        0%, 100% { transform: rotate(0deg); }
        50% { transform: rotate(30deg); }
      }
      `,
      `
      <line x1="35" y1="156" x2="245" y2="156" class="gym-floor" />
      <line x1="120" y1="146" x2="206" y2="146" class="gym-muscle" />
      <g class="st-reach">
        <line x1="120" y1="146" x2="120" y2="96" class="gym-body" />
        <circle cx="120" cy="82" r="11" class="gym-head" />
        <line x1="120" y1="106" x2="164" y2="112" class="gym-body" />
      </g>
      `,
      "🧘 Estirá suave y respirá profundo sin rebotar"
    ),

  generic: () =>
    wrapSvg(
      `
      .gn-w { animation: gnUp 2s ease-in-out infinite; }
      @keyframes gnUp { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-22px); } }
      `,
      `
      <line x1="45" y1="162" x2="235" y2="162" class="gym-floor" />
      <circle cx="140" cy="48" r="12" class="gym-head" />
      <line x1="140" y1="62" x2="140" y2="118" class="gym-body" />
      <path d="M 140 118 L 126 160 M 140 118 L 154 160" class="gym-body" />
      <g class="gn-w">
        <path d="M 110 88 L 170 88" class="gym-muscle" />
        <rect x="96" y="78" width="16" height="20" rx="4" class="gym-weight" />
        <rect x="168" y="78" width="16" height="20" rx="4" class="gym-weight" />
      </g>
      `,
      "💪 Ejecución controlada • Priorizá siempre la técnica"
    )
};

export function renderExerciseAnimation(exercise) {
  const type = detectMovementType(exercise);
  const builder = TEMPLATES[type] || TEMPLATES.generic;
  return builder();
}
