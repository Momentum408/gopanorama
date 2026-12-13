(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || navigator.connection?.saveData || !('IntersectionObserver' in window)) return;

  document.querySelectorAll('.section-emblem').forEach(video => {
    let inView = false;
    let finished = false;

    function showStill() {
      if (finished) return;
      finished = true;
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      reduced.removeEventListener('change', sync);
      video.classList.remove('awaiting-reveal');
      if (video.hasAttribute('src')) {
        video.removeAttribute('src');
        video.load();
      }
    }

    function sync() {
      if (finished) return;
      if (reduced.matches) return showStill();
      if (!inView || document.hidden) {
        video.pause();
        return;
      }
      if (!video.hasAttribute('src')) video.src = video.dataset.src;
      video.play().catch(error => {
        if (error.name !== 'AbortError') showStill();
      });
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= .5;
      sync();
    }, { threshold: [0, .5] });

    video.classList.add('awaiting-reveal');
    video.addEventListener('playing', () => video.classList.remove('awaiting-reveal'), { once: true });
    video.addEventListener('ended', showStill, { once: true });
    video.addEventListener('error', showStill, { once: true });
    reduced.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    observer.observe(video);
  });
})();
