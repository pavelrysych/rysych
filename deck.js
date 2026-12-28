// The square above the name: its film plays unless motion is paused or reduced, or the first screen is gone.
(() => {
  const film = document.querySelector('.deck video');
  if (!film) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = document.querySelector('.motion-toggle')?.classList.contains('is-paused') || false;
  const sync = () => { if (paused || still.matches || document.hidden || scrollY > innerHeight) film.pause(); else film.play().catch(() => {}); };
  document.addEventListener('motionchange', (e) => { paused = e.detail.paused; sync(); });
  document.addEventListener('visibilitychange', sync);
  still.addEventListener('change', sync);
  addEventListener('scroll', () => { if (film.paused === scrollY <= innerHeight) sync(); }, { passive: true });
  sync();
})();
