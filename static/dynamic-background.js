/** Slow parallax on full-page hero background (fixed attachment + scroll offset) */

(function initPageBackdropParallax() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const layer = document.querySelector(".page-backdrop__image");
  if (!layer) return;

  let ticking = false;

  function update() {
    const y = window.scrollY;
    const shift = Math.max(-56, Math.min(56, y * 0.035));
    layer.style.backgroundPosition = `center calc(50% + ${shift}px)`;
    ticking = false;
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );

  window.addEventListener("resize", update, { passive: true });
  update();
})();
