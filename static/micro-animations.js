/** Micro-animations: hover glow helpers, glass section transitions, floating icons */

(function initMicroAnimations() {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document
    .querySelectorAll(
      [
        ".sidebar__link",
        ".tabs__btn",
        ".lang-switcher__trigger",
        ".lang-switcher__option",
        ".app-topbar__menu",
        ".profile-card__cta",
        ".goal-chips button",
        ".hints li",
        ".beauty-card__see-more",
      ].join(", ")
    )
    .forEach((el) => el.classList.add("btn-glow"));

  const sections = document.querySelectorAll(".content-section");

  const sectionTargets = {
    hero: document.getElementById("placeholder"),
    ask: document.getElementById("chat-form"),
    sources: document.getElementById("results-area"),
    profile: document.getElementById("profile-settings"),
    settings: document.getElementById("profile-settings"),
  };

  function pulseSection(el) {
    if (!el || reduced) return;
    el.classList.remove("is-section-entering");
    void el.offsetWidth;
    el.classList.add("is-section-entering");
    window.setTimeout(() => el.classList.remove("is-section-entering"), 650);
  }

  function setActiveSection(key) {
    if (reduced) return;
    sections.forEach((el) => el.classList.remove("is-section-active"));
    const target = sectionTargets[key];
    if (target) {
      target.classList.add("is-section-active");
      pulseSection(target);
    }
  }

  if (sections.length && !reduced) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-section-active");
          }
        });
      },
      { rootMargin: "-10% 0px -50% 0px", threshold: 0.06 }
    );
    sections.forEach((el) => observer.observe(el));
  }

  document.querySelectorAll(".sidebar__link[data-nav]").forEach((link) => {
    link.addEventListener("click", () => {
      const nav = link.dataset.nav;
      if (nav) setActiveSection(nav);
      const sidebar = document.getElementById("sidebar");
      sidebar?.classList.add("is-sidebar-glow");
      window.setTimeout(() => sidebar?.classList.remove("is-sidebar-glow"), 700);
    });
  });

  const welcome = document.getElementById("placeholder");
  if (welcome) welcome.classList.add("is-section-active");

  /* Floating icons — gentle drift while scrolling */
  const floatEls = document.querySelectorAll(".float-icon");
  if (!floatEls.length || reduced) return;

  floatEls.forEach((el, i) => {
    el.classList.add("float-icon--idle");
    el.dataset.floatPhase = String(i * 0.65);
  });

  let scrollTicking = false;

  function updateFloat() {
    const y = window.scrollY;
    floatEls.forEach((el) => {
      const phase = Number(el.dataset.floatPhase || 0);
      const drift = Math.sin(y * 0.008 + phase) * 4;
      el.style.transform = `translateY(${drift}px)`;
    });
    scrollTicking = false;
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateFloat);
      }
    },
    { passive: true }
  );

  updateFloat();
})();
