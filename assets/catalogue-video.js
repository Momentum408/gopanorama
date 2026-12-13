(() => {
  const video = document.querySelector(".catalogue-work-video");
  if (!video) return;

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  video.defaultPlaybackRate = 0.65;
  video.playbackRate = 0.65;
  if (!reducedMotion.matches) video.play().catch(() => {});
  reducedMotion.addEventListener("change", (event) => {
    if (event.matches) video.pause();
  });
})();
