// =========================================================
// MOTOR DE EFECTOS VISUALES Y MICRO-INTERACCIONES (GymTrack)
// - Parallax sutil en fondo cinematográfico
// - Animación staggered en tarjetas de ejercicio
// - Partículas de celebración al tildar ejercicio
// - Animación de contadores de progreso
// =========================================================

export function initUIEffects() {
  // 1. Asegurar contenedor de fondo con Parallax
  setupParallaxBackground();

  // 2. Escuchar cambios de vista y clicks
  setupGlobalListeners();
}

function setupParallaxBackground() {
  if (document.querySelector(".app-bg-wrapper")) return;

  const wrapper = document.createElement("div");
  wrapper.className = "app-bg-wrapper";

  const img = document.createElement("div");
  img.className = "app-bg-image";

  const scrim = document.createElement("div");
  scrim.className = "app-bg-scrim";

  const atmosphere = document.createElement("div");
  atmosphere.className = "app-bg-atmosphere";

  wrapper.appendChild(img);
  wrapper.appendChild(scrim);
  wrapper.appendChild(atmosphere);
  document.body.prepend(wrapper);

  // Efecto Parallax sutil al hacer scroll
  window.addEventListener("scroll", () => {
    const scrolled = window.scrollY;
    img.style.transform = `translateY(${scrolled * 0.12}px) scale(${1 + scrolled * 0.0002})`;
  }, { passive: true });
}

function setupGlobalListeners() {
  // Escuchar clicks en botones check para efecto partículas
  document.addEventListener("click", (e) => {
    const checkBtn = e.target.closest(".check-btn");
    if (checkBtn && checkBtn.classList.contains("checked")) {
      const rect = checkBtn.getBoundingClientRect();
      createCelebrationParticles(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }
  });

  // Observar cuando se monta la lista de ejercicios para aplicar stagger
  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.addedNodes.length) {
        applyStaggerToCards();
      }
    }
  });

  const mainEl = document.getElementById("app-main");
  if (mainEl) {
    observer.observe(mainEl, { childList: true, subtree: true });
  }

  // Primera carga
  applyStaggerToCards();
}

export function applyStaggerToCards() {
  const cards = document.querySelectorAll(".exercise-card");
  cards.forEach((card, index) => {
    if (!card.classList.contains("stagger-in")) {
      card.style.animationDelay = `${index * 55}ms`;
      card.classList.add("stagger-in");
    }
  });
}

export function createCelebrationParticles(x, y) {
  const colors = ["#22c55e", "#10b981", "#3b82f6", "#f59e0b", "#fbbf24", "#38bdf8"];
  const count = 18;

  for (let i = 0; i < count; i++) {
    const particle = document.createElement("div");
    particle.className = "ui-particle";

    const color = colors[Math.floor(Math.random() * colors.length)];
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
    const speed = 40 + Math.random() * 70;
    const dx = Math.cos(angle) * speed;
    const dy = Math.sin(angle) * speed - (15 + Math.random() * 25); // empuje hacia arriba

    particle.style.backgroundColor = color;
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    particle.style.setProperty("--dx", `${dx}px`);
    particle.style.setProperty("--dy", `${dy}px`);

    document.body.appendChild(particle);

    setTimeout(() => {
      particle.remove();
    }, 800);
  }
}
