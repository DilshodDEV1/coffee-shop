/* Cinematic video background. The 3D cup stays as a fallback if the video cannot play. */
window.HeroVideo = (() => {
  /** @param {string} src path to an mp4/webm file, empty to disable */
  function init(src) {
    const video = document.getElementById("heroVideo");
    const hero = document.getElementById("hero");
    if (!src || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    video.addEventListener("error", () => console.error("Hero video failed to load:", src));
    video.addEventListener("playing", () => hero.classList.add("has-video"), { once: true });
    video.muted = true;
    video.src = src;
    video.play().catch((error) => console.error("Hero video autoplay blocked:", error));
  }
  return { init };
})();
