// The résumé as one film. The scroll moves the camera from stop to stop; at a stop the picture is a living loop.
// A wide screen winds a video under the scroll, with stored frames below it until it has loaded; a phone draws stored frames.
// Units are screens of scroll. Files: assets/story/rest{1..9} are the stops, fly{1..8} the flights between them.

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tall = innerWidth / innerHeight < .9;
const set = tall ? 'm' : 'd';
// A large sharp screen that plays AV1 gets the 2560 px loops and 1920 px flights: they weigh no more than the smaller H.264 ones.
const big = !tall && matchMedia('(min-width: 1950px), (min-width: 1200px) and (min-resolution: 1.4dppx)').matches;
const av1 = big && document.createElement('video').canPlayType('video/mp4; codecs="av01.0.12M.08"') === 'probably';
const thin = tall || navigator.connection?.saveData;
const at = '/assets/story/', v = '?v=4';
const STOPS = 9, COUNT = 97;           // a phone uses every frame, a wide screen every fourth one
const REST = .95, FLY = 1.8;           // length of a stop and of a flight
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const part = (x, a, b) => clamp((x - a) / (b - a));
const from = (i) => (i - 1) * (REST + FLY);          // where stop i begins
const LENGTH = from(STOPS) + .6;

const root = document.querySelector('[data-film]');
if (root) {
  const stage = root.querySelector('.film__stage'), canvas = root.querySelector('canvas'), c = canvas.getContext('2d', { alpha: false });
  const shade = root.querySelector('.film__shade');
  const beats = [...root.querySelectorAll('.beat')];  // one per stop, in order
  const ticks = [...root.querySelectorAll('.film__track a')];
  // The place and the year are typed letter by letter, like the opening titles of a mission.
  root.querySelectorAll('.beat__where').forEach((el) => {
    const text = el.textContent, type = document.createElement('span'), read = document.createElement('span');
    type.className = 'beat__type'; type.setAttribute('aria-hidden', 'true'); read.className = 'visually-hidden'; read.textContent = text;
    [...text].forEach((ch, n) => { const i = document.createElement('i'); i.textContent = ch; i.style.setProperty('--n', n + 6); type.append(i); });
    el.replaceChildren(read, type);
  });
  root.style.height = `${(LENGTH + 1) * 100}svh`;
  let w = 0, h = 0, p = null, running = false, last = 0;

  /* ---------- Pictures ---------- */
  const ready = (i) => i && i.complete && i.naturalWidth > 0;
  const picture = (src) => { const i = new Image(); i.decoding = 'async'; i.onload = wake; i.src = src; return i; };
  const stills = {}, reels = {};
  const still = (i) => { const s = stills[i] ||= picture(`${at}rest${i}-${big ? 'x' : set}.webp${v}`); return ready(s) ? s : null; };
  const load = async (i) => { // coarse frames first, so an early scroll already has something to show
    if (reels[i]) return reels[i].done;
    const order = [], seen = new Set(), frames = Array(COUNT);
    for (const step of tall ? [32, 16, 8, 4, 2, 1] : [32, 16, 8, 4]) for (let k = 0; k < COUNT; k += step) if (!seen.has(k)) { seen.add(k); order.push(k); }
    let next = 0;
    const pull = async () => { while (next < order.length) { const k = order[next++], img = frames[k] = picture(`${at}fly${i}-${set}-${k}.webp${v}`); await new Promise((ok) => { img.addEventListener('load', ok); img.onerror = ok; }); } };
    reels[i] = { frames, done: Promise.all(Array.from({ length: 10 }, pull)) };
    return reels[i].done;
  };
  const frame = (i, t) => {
    const f = reels[i]?.frames; if (!f) return null;
    const want = Math.round(clamp(t) * (COUNT - 1)), way = Math.sign(want - (f.last ?? want));
    if (want !== f.last) { f.last = want; for (let k = 1; way && k < 5; k++) f[want + way * k]?.decode?.().catch(() => {}); }
    for (let d = 0; d < COUNT; d++) { if (ready(f[want - d])) return f[want - d]; if (ready(f[want + d])) return f[want + d]; }
    return null;
  };
  const draw = (img) => { const z = Math.max(w / img.naturalWidth, h / img.naturalHeight), a = img.naturalWidth * z, b = img.naturalHeight * z; c.drawImage(img, (w - a) / 2, (h - b) / 2, a, b); };

  /* ---------- Videos ---------- */
  const clips = {};
  const clip = (name) => {
    if (clips[name]) return clips[name];
    const e = clips[name] = document.createElement('video'), url = `${at}${name}-${av1 && !thin ? 'x' : set}.mp4${v}`, fly = name.startsWith('fly');
    e.muted = e.playsInline = true; e.loop = !fly; e.preload = 'auto'; e.tabIndex = -1; e.fly = fly;
    for (const a of ['muted', 'playsinline', 'disablepictureinpicture', 'disableremoteplayback']) e.setAttribute(a, ''); e.setAttribute('aria-hidden', 'true');
    if (fly) { e.style.zIndex = 0; fetch(url).then((r) => r.blob()).then((b) => { e.src = URL.createObjectURL(b); }).catch(() => { e.src = url; }); e.addEventListener('seeked', () => { e.at = e.currentTime; wake(); }); }
    else e.src = url;
    e.addEventListener('loadeddata', wake);
    stage.insertBefore(e, shade);
    return e;
  };
  const paused = () => calm || document.querySelector('.motion-toggle.is-paused');
  const loop = (i, a = 1) => { const e = clip(`rest${i}`); e.want = e.readyState > 1 ? a : 0; };

  /* ---------- One frame of the page ---------- */
  function tick(now) {
    let again = false;
    const box = root.getBoundingClientRect(), goal = clamp(-box.top / h, 0, LENGTH), seen = box.top < innerHeight && box.bottom > 0;
    const dt = Math.min(50, now - last || 16); last = now;
    if (p === null || calm) p = goal; else { p += (goal - p) * (1 - Math.exp(-dt / 68)); if (Math.abs(goal - p) < .0006) p = goal; else again = true; }
    for (const e of Object.values(clips)) e.want = null;
    let i = clamp(Math.floor(p / (REST + FLY)) + 1, 1, STOPS), t = i < STOPS ? part(p, from(i) + REST, from(i + 1)) : 0;
    if (calm) { if (t > .5) i++; t = 0; }
    t = t * .12 + t * t * (3 - 2 * t) * .88; // the camera leaves and arrives gently
    if (seen && w) {
      let img;
      if (t > 0) {
        img = frame(i, t) || still(t < .5 ? i : i + 1);
        if (!tall) { // wind the flight: one seek at a time, always to the latest place
          const e = clip(`fly${i}`);
          if (e.readyState > 0 && e.duration) { const to = Math.min(e.duration - .03, t * e.duration); if (Math.abs(e.currentTime - to) > .02) { if (!e.seeking) e.currentTime = to; again = true; } if (Math.abs((e.at ?? -9) - to) < .5) e.want = 1; }
        }
        if (t < .06) loop(i, 1 - t / .06); // the loop lets go of the picture softly
      } else { img = still(i) || (i > 1 && frame(i - 1, 1)); if (!calm) loop(i); }
      if (img) { draw(img); root.classList.add('is-ready'); }
    }
    let dark = 0;
    beats.forEach((el, k) => {
      const a = from(k + 1), b = a + REST, o = k === 0 ? 1 - part(p, .45, .85) : k === STOPS - 1 ? part(p, a - .25, a + .1) : Math.min(part(p, a - .3, a + .02), 1 - part(p, b - .06, b + .24));
      const x = calm ? +(k === i - 1) : o; dark = Math.max(dark, x);
      if (el.o !== x) { el.o = x; el.style.opacity = x; el.style.transform = calm ? '' : `translateY(${(p < a + REST / 2 ? 1 : -1) * (1 - x) * 22}px)`; el.style.visibility = x > .01 ? 'visible' : 'hidden'; }
      if (x > .5 !== el.typed && (x > .5 || x < .02)) { el.typed = x > .5; el.classList.toggle('is-in', el.typed); }
    });
    shade.style.opacity = dark;
    const here = t > .5 ? i + 1 : i; if (root.dataset.stop != here) root.dataset.stop = here; ticks.forEach((a, k) => a.toggleAttribute('aria-current', k + 1 === here));
    for (const e of Object.values(clips)) {
      const show = seen ? e.want || 0 : 0, on = seen && e.want !== null;
      if (e.shown !== show) e.style.opacity = e.shown = show;
      if (e.fly) continue;
      if (on && e.on === false) e.currentTime = 0; // begins on the frame the flight ended with
      e.on = on;
      if (on && !paused()) { if (e.paused) e.play().catch(() => {}); } else if (!e.paused) e.pause();
    }
    if (again && seen) requestAnimationFrame(tick); else running = false;
  }
  function wake() { if (!running) { running = true; requestAnimationFrame(tick); } }

  /* ---------- Loading: from where the reader is, forwards ---------- */
  const settled = (e) => e.readyState > 3 || e.error ? 0 : new Promise((ok) => { for (const n of ['canplaythrough', 'error']) e.addEventListener(n, ok, { once: true }); setTimeout(ok, 9000); });
  const done = new Set(); let filling = false;
  const fill = async () => {
    if (filling || calm) { if (calm) for (let i = 1; i <= STOPS; i++) still(i); return; }
    filling = true;
    for (;;) {
      const i = clamp(Math.floor((p || 0) / (REST + FLY)) + 1, 1, STOPS);
      const line = [i, i + 1, i + 2, ...(thin ? [] : Array.from({ length: STOPS }, (_, k) => k + 1))].filter((n) => n <= STOPS && !done.has(n));
      if (!line.length) break;
      const n = line[0]; done.add(n);
      still(n); still(Math.min(STOPS, n + 1));
      await settled(clip(`rest${n}`));
      if (n < STOPS) { await load(n); if (!tall) clip(`fly${n}`); }
    }
    filling = false;
  };

  const measure = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
    c.setTransform(d, 0, 0, d, 0, 0); c.imageSmoothingQuality = 'high'; wake();
  };
  new ResizeObserver(measure).observe(canvas);
  addEventListener('scroll', () => { wake(); fill(); }, { passive: true });
  document.addEventListener('click', (e) => { if (e.target.closest('.motion-toggle')) setTimeout(wake); });
  ticks.forEach((a, k) => a.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: root.offsetTop + (from(k + 1) + (k ? .3 : 0)) * h, behavior: calm ? 'auto' : 'smooth' }); }));
  // the header is white over the film and black over the page
  new IntersectionObserver(([e]) => document.body.classList.toggle('on-film', e.isIntersecting), { rootMargin: '0px 0px -94% 0px' }).observe(root);
  measure(); fill();
}
