// =========================================================
// CATÁLOGO DE GIFs REALES DE GIMNASIO (ExerciseGymGifsDB)
// - 1.323 GIFs animados reales servidos por CDN (jsDelivr)
// - Sin API key, sin descargar archivos a tu repo
// - Búsqueda automática por ejercicio + buscador manual en el modal
// =========================================================

const CDN_BASE = "https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0";
const CATALOG_URL = `${CDN_BASE}/api/es/exercises.json`;

let catalogPromise = null;
let cachedCatalog = null;

// Palabras clave exactas (en inglés del slug del catálogo) para cada ejercicio de tu PDF
const PRESET_QUERIES = {
  "d1-ex1": ["goblet squat", "hack squat", "dumbbell squat"],
  "d1-ex2": ["leg press", "sled leg press"],
  "d1-ex3": ["reverse lunge", "dumbbell lunge", "lunge"],
  "d1-ex4": ["leg extension"],
  "d1-ex5": ["hip abduction", "abductor"],
  "d1-ex6": ["hip adduction", "adductor"],
  "d1-ex7": ["standing calf raise", "calf raise"],
  "d1-ex8": ["wall sit", "squat"],

  "d2-ex1": ["incline dumbbell press", "incline chest press", "incline press"],
  "d2-ex2": ["dumbbell bench press", "chest press", "bench press"],
  "d2-ex3": ["pec deck", "chest fly", "butterfly"],
  "d2-ex4": ["seated dumbbell shoulder press", "shoulder press"],
  "d2-ex5": ["dumbbell lateral raise", "lateral raise"],
  "d2-ex6": ["triceps pushdown", "cable pushdown", "rope pushdown"],
  "d2-ex7": ["overhead triceps extension", "triceps extension"],
  "d2-ex8": ["front plank", "plank", "crunch"],

  "d3-ex1": ["lat pulldown", "pulldown"],
  "d3-ex2": ["chest supported row", "seated row", "cable row"],
  "d3-ex3": ["straight arm pulldown", "cable pullover", "pullover"],
  "d3-ex4": ["face pull", "cable face pull"],
  "d3-ex5": ["reverse fly", "rear delt", "reverse pec deck"],
  "d3-ex6": ["dumbbell curl", "biceps curl", "alternating curl"],
  "d3-ex7": ["hammer curl"],
  "d3-ex8": ["dead bug", "plank"],

  "d4-ex1": ["hip thrust", "barbell hip thrust"],
  "d4-ex2": ["romanian deadlift", "stiff leg deadlift"],
  "d4-ex3": ["lying leg curl", "seated leg curl", "leg curl"],
  "d4-ex4": ["bulgarian split squat", "split squat", "step up"],
  "d4-ex5": ["cable glute kickback", "glute kickback", "kickback"],
  "d4-ex6": ["glute bridge", "hip bridge"],
  "d4-ex7": ["hip abduction", "abductor"],
  "d4-ex8": ["seated calf raise", "calf raise"],

  "d5-ex1": ["one arm dumbbell row", "single arm row", "dumbbell row"],
  "d5-ex2": ["shoulder press", "overhead press"],
  "d5-ex3": ["pec deck", "chest fly"],
  "d5-ex4": ["close grip lat pulldown", "underhand lat pulldown", "lat pulldown"],
  "d5-ex5": ["seated chest press", "machine chest press", "chest press"],
  "d5-ex6": ["lateral raise", "biceps curl"],
  "d5-ex7": ["bench dip", "triceps dip", "triceps kickback"],
  "d5-ex8": ["face pull"],
  "d5-ex9": ["leg raise", "side plank", "bird dog"],

  "d6-ex1": ["treadmill", "walking", "incline walk"],
  "d6-ex2": ["elliptical", "stationary bike", "cycle"],
  "d6-ex3": ["bicycle crunch", "air bike", "crunch"],
  "d6-ex4": ["stretch", "hamstring stretch"]
};

function normalize(str = "") {
  return String(str)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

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

export async function loadGifCatalog() {
  if (cachedCatalog) return cachedCatalog;
  if (catalogPromise) return catalogPromise;

  catalogPromise = fetch(CATALOG_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((raw) => {
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.exercises)
        ? raw.exercises
        : Array.isArray(raw?.data)
        ? raw.data
        : [];

      cachedCatalog = list
        .map((item) => {
          const file = item.file || "";
          const gifUrl = item.gifUrl || (file ? `${CDN_BASE}/${file}` : "");
          const slugText = file.replace(/\.gif$/i, "").replace(/[/_-]+/g, " ");
          const name = item.name || item.nameEs || slugText;
          return {
            id: item.id || file,
            name,
            muscle: item.muscle || "",
            equipment: item.equipment || "",
            gifUrl,
            instructions: Array.isArray(item.instructions) ? item.instructions : [],
            searchBlob: normalize(`${name} ${slugText} ${item.muscle || ""} ${item.equipment || ""}`)
          };
        })
        .filter((item) => Boolean(item.gifUrl));

      return cachedCatalog;
    })
    .catch((err) => {
      catalogPromise = null;
      console.warn("No se pudo cargar el catálogo de GIFs:", err);
      return [];
    });

  return catalogPromise;
}

function scoreMatch(item, query) {
  const normQuery = normalize(query);
  if (!normQuery) return 0;

  if (item.searchBlob.includes(normQuery)) {
    return 100 - Math.min(40, item.searchBlob.length / 5);
  }

  const tokens = normQuery.split(" ").filter((t) => t.length >= 2);
  if (tokens.length === 0) return 0;

  let hits = 0;
  for (const token of tokens) {
    if (item.searchBlob.includes(token)) hits += 1;
  }
  return (hits / tokens.length) * 70;
}

export async function findBestGifForExercise(exercise) {
  const catalog = await loadGifCatalog();
  if (!catalog.length) return null;

  const queries = [
    ...(PRESET_QUERIES[exercise?.id] || []),
    exercise?.name || ""
  ].filter(Boolean);

  let bestItem = null;
  let bestScore = 0;

  for (let qIdx = 0; qIdx < queries.length; qIdx++) {
    const q = queries[qIdx];
    const priorityBonus = qIdx === 0 ? 15 : qIdx === 1 ? 8 : 0;

    for (const item of catalog) {
      const score = scoreMatch(item, q);
      if (score > 35 && score + priorityBonus > bestScore) {
        bestScore = score + priorityBonus;
        bestItem = item;
      }
    }
    if (bestScore >= 100) break;
  }

  return bestItem;
}

export async function searchCatalogGifs(query, limit = 18) {
  const catalog = await loadGifCatalog();
  if (!catalog.length) return [];

  const clean = normalize(query);
  if (!clean) return catalog.slice(0, limit);

  return catalog
    .map((item) => ({ item, score: scoreMatch(item, clean) }))
    .filter((entry) => entry.score > 25)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.item);
}
