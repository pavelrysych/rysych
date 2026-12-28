// The square in the corner of the homepage: its film plays unless motion is paused or reduced.
(() => {
  const film = document.querySelector('.deck video');
  if (!film) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = document.querySelector('.motion-toggle')?.classList.contains('is-paused') || false;
  const sync = () => { if (paused || still.matches || document.hidden) film.pause(); else film.play().catch(() => {}); };
  document.addEventListener('motionchange', (e) => { paused = e.detail.paused; sync(); });
  document.addEventListener('visibilitychange', sync);
  still.addEventListener('change', sync);
  sync();
})();
