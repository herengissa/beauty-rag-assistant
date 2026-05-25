/** Floating label + ask field state + profile drawer reveal for Soft Beauty */

(function initSoftBeautyForm() {
  const textarea = document.getElementById("question");
  if (textarea) {
    const syncValue = () => {
      textarea.classList.toggle("has-value", textarea.value.trim().length > 0);
    };

    textarea.addEventListener("input", syncValue);
    textarea.addEventListener("change", syncValue);
    syncValue();
  }

  const profileDrawer = document.getElementById("profile-settings");
  if (!profileDrawer) return;

  const replayReveal = () => {
    profileDrawer.classList.remove("is-profile-reveal");
    void profileDrawer.offsetWidth;
    profileDrawer.classList.add("is-profile-reveal");
    window.setTimeout(() => profileDrawer.classList.remove("is-profile-reveal"), 950);
  };

  profileDrawer.addEventListener("toggle", () => {
    if (profileDrawer.open) replayReveal();
  });

  if (profileDrawer.open) replayReveal();
})();
