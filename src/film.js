// The story: one signal travels through the body. Scroll drives the camera.
// Each [data-film] section is tall; its stage is pinned and a canvas draws the frame for the scroll position.
// The film moves only when the reader scrolls. On a wide screen a flight is a video that the scroll winds back and forth,
// with a few stored frames under it until it has loaded; a phone draws stored frames. Inside a scene a loop is always alive.
// Units below are screens of scroll.

import { bolt } from './current.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tall = innerWidth / innerHeight < .9;
const set = tall ? 'm' : 'd';
const thin = tall || navigator.connection?.saveData; // phones take every second frame
const at = '/assets/film/';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const part = (v, a, b) => clamp((v - a) / (b - a));
const ease = (t) => t * t * (3 - 2 * t);

const COUNT = { orbit: 79, tv: 63, nerve: 75, door: 75 }; // every other clip has 49 frames; a wide screen stores every second one
const reels = {};
const picture = (src) => { const i = new Image(); i.decoding = 'async'; i.src = src; return i; };
const ready = (i) => i && i.complete && i.naturalWidth > 0;

// Coarse frames first, so an early scroll already has something to show.
const load = (name) => {
  if (reels[name]) return reels[name].done;
  const n = COUNT[name] || 49, order = [], seen = new Set();
  for (const step of calm ? [n - 1 - (n - 1) % 2] : tall ? [16, 8, 4, 2, 1] : [16, 8, 4, 2]) for (let i = 0; i < n; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
  const reel = reels[name] = { frames: Array(n) };
  let next = 0;
  const pull = async () => {
    while (next < order.length) {
      const i = order[next++], img = picture(`${at}${name}-${set}-${i}.webp?v=8`);
      reel.frames[i] = img;
      await new Promise((ok) => { img.onload = img.onerror = ok; });
      wake();
    }
  };
  reel.done = Promise.all(Array.from({ length: 12 }, pull));
  return reel.done;
};
const frame = (name, t) => {
  const f = reels[name]?.frames;
  if (!f) return null;
  const want = Math.round(clamp(t) * (f.length - 1)), way = Math.sign(want - (f.last ?? want));
  if (want !== f.last) { f.last = want; for (let k = 1; way && k < 6; k++) f[want + way * k]?.decode?.().catch(() => {}); } // decode ahead of the scroll
  for (let d = 0; d < f.length; d++) { if (ready(f[want - d])) return f[want - d]; if (ready(f[want + d])) return f[want + d]; }
  return null;
};

/* ---------- Drawing ---------- */

const cover = (s, img, fx = .5, tx = .5, k = 1, fy = .5) => {
  const iw = img.videoWidth || img.naturalWidth, ih = img.videoHeight || img.naturalHeight;
  const z = Math.max(s.w / iw, s.h / ih) * k;
  const x = clamp(s.w * tx - fx * iw * z, s.w - iw * z, 0), y = clamp(s.h * .5 - fy * ih * z, s.h - ih * z, 0);
  s.c.drawImage(img, x, y, iw * z, ih * z);
  return [x, y, iw * z, ih * z];
};
// Stills: what a scene shows before its video has loaded.
const stills = {};
const still = (name) => { const i = stills[name] ||= picture(`${at}${name}-${set}.webp?v=8`); if (!ready(i)) i.onload ||= wake; return ready(i) ? i : null; };
const rest = (s, name, a, draw) => { const i = a > 0 && still(name); if (i) { s.c.globalAlpha = Math.min(1, a); draw(i); s.c.globalAlpha = 1; } };

// Living scenes: short loops, shown as real video above the canvas, each in its own stage.
const sharp = !tall && innerWidth * (devicePixelRatio || 1) > 1950 && !thin;
// Flights: clip and the stretch of scroll it covers. Between two flights a loop is running.
const FLY = {
  sight: [['orbit', .3, 3], ['gaze', 3.35, 5.2], ['tv', 8.3, 10.1], ['nerve', 10.1, 12.1]],
  brain: [['tomind', 0, 1.6], ['tohall', 2.7, 4.2], ['door', 5.3, 6.8]],
  voice: [['toloft', 1.5, 3]],
  muscle: [['tofibre', 1.6, 3.1]],
  hand: [['todesk', 1.6, 3.1]],
};
const FLIGHT = new Set(Object.values(FLY).flat().map((c) => c[0]));
const loops = {};
const LOOPS = { sight: ['back', 'orbit', 'gaze', 'room', 'tv', 'nerve'], brain: ['tomind', 'mind', 'tohall', 'wall', 'door', 'gate'], voice: ['ear', 'toloft', 'talk'], muscle: ['rope', 'tofibre', 'crew'], hand: ['palmtop', 'todesk', 'desk', 'kid'] };
const HOME = Object.fromEntries(Object.entries(LOOPS).flatMap(([k, v]) => v.map((n) => [n, k])));
const BIG = new Set(['room', 'kid', 'tv', 'nerve', 'wall', 'door', 'gate', 'talk', 'crew', 'desk']); // these also exist in 1440p
const loop = (name) => {
  if (loops[name]) return loops[name];
  const v = loops[name] = document.createElement('video');
  v.muted = v.playsInline = true; v.loop = !FLIGHT.has(name); v.preload = 'auto'; v.tabIndex = -1; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
  const url = `${at}${name === 'kid' ? 'room' : name}-${sharp && BIG.has(name) ? 'x' : set}.mp4?v=8`;
  if (FLIGHT.has(name)) fetch(url).then((r) => r.blob()).then((b) => { v.src = URL.createObjectURL(b); }).catch(() => { v.src = url; }); // wound from memory, so every seek is instant
  else v.src = url;
  v.dataset.clip = name; if (FLIGHT.has(name)) v.style.zIndex = 0; // a loop fades out over the flight that follows it
  if (FLIGHT.has(name)) v.addEventListener('seeked', () => { v.at = v.currentTime; wake(); }); v.addEventListener('loadeddata', wake);
  document.querySelector(`[data-film=${HOME[name]}] .film__stage`).append(v);
  return v;
};
const paused = () => calm || document.querySelector('.motion-toggle.is-paused');
const run = (name, show) => { const v = loop(name); v.want = show; return v; }; // show: opacity, or 0 when the canvas draws it
const live = (s, name, fallback, a = 1) => { if (fallback) cover(s, fallback); const v = run(name, a); if (v.readyState < 2) v.want = 0; };

const PUPIL = { x: tall ? .514 : .491, y: .487, r: .061 }; // centre, and radius as a share of the picture's height

// The signal fires: a flash of current in one scene, and the next one is already behind it.
const fire = (s, w, now, next) => {
  const c = s.c, v = loop(now), img = w > .5 && still(next), cx = s.w / 2, cy = s.h / 2, blaze = Math.sin(Math.PI * w) ** 1.5;
  run(now, 0);
  if (img) cover(s, img, .5, .5, 1 + .12 * (1 - part(w, .5, 1)) ** 2);
  else if (v.readyState > 1) { cover(s, v, .5, .5, 1 + 1.6 * w * w); if (!paused()) s.live = true; }
  if (blaze > .01) {
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(s.w, s.h) * .56);
g.addColorStop(0, `rgba(214,228,255,${blaze})`); g.addColorStop(.3, `rgba(70,120,255,${blaze * .85})`); g.addColorStop(1, `rgba(8,20,90,${blaze * .7})`);
    c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(0, 0, s.w, s.h); c.globalCompositeOperation = 'source-over';
  }
  if (w > .08 && w < .85) { s.live = true; for (let i = 0; i < 5; i++) { const a = Math.random() * 6.3; bolt(c, cx, cy, cx + Math.cos(a) * s.w * .6, cy + Math.sin(a) * s.h * .6, { width: 2.2, colour: '#fff', glow: '#4d86ff' }); } }
};

// Plays the part of the film at p: a flight under the scroll, or the loop that runs until the next flight.
const reel = (s, p, line) => { // line: the loops, in order; a section that opens with a flight has one fewer
  const fly = FLY[s.name], i = fly.findLastIndex((f) => p >= f[1]), open = line.length > fly.length ? 1 : 0;
  const before = line[i + open - 1], after = line[i + open], f = fly[i];
  if (f && p < f[2]) {
    const t = part(p, f[1], f[2]), img = frame(f[0], t) || (before && still(before));
    if (img) cover(s, img);
    if (before && t < .07) live(s, before, null, 1 - t / .07);
    return Boolean(img);
  }
  const img = f ? frame(f[0], 1) : still(after);
  live(s, after, img);
  return Boolean(img) || loops[after].readyState > 1;
};

const TOUR = ['back', null, 'room', null, null];
const SCENES = {
  // you, from behind → round to the face → his eye → a winter evening → through the television → up the nerve
  sight(s, p) {
    if (p < 5.2 || p >= 8.3) {
      if (p >= 3 && p < 3.35) { const img = frame('gaze', 0) || frame('orbit', 1); if (img) cover(s, img); return Boolean(img); }
      const done = p < 5.2 ? reel(s, p, TOUR) : reel(s, Math.min(p, 12.099), TOUR);
      if (p > 11.8) { // the node in the middle keeps firing
        const m = Math.min(s.w, s.h), k = 1 - part(p, 12.7, 13);
        for (let i = 0; i < 3 && k; i++) { const a = Math.random() * 6.3; bolt(s.c, s.w / 2, s.h / 2, s.w / 2 + Math.cos(a) * m * .5 * k, s.h / 2 + Math.sin(a) * m * .42 * k, { width: 1.6, colour: '#cfe0ff', glow: '#4d86ff' }); }
        s.live = true;
      }
      return done;
    }
    if (p >= 6.3) { live(s, 'room', frame('tv', 0)); return true; }
    const c = s.c, room = loop('room'), t = part(p, 5.2, 6.3), k = 1 + 24 * t ** 2.6, img = frame('gaze', 1);
    if (!img) return false;
    const z = Math.max(s.w / img.naturalWidth, s.h / img.naturalHeight) * k, ih = img.naturalHeight;
    const cx = s.w * .5 + (PUPIL.x - .5) * img.naturalWidth * z / k * (1 - t), cy = s.h * .5 + (PUPIL.y - .5) * ih * z / k * (1 - t);
    c.fillStyle = '#000'; c.fillRect(0, 0, s.w, s.h);
    c.drawImage(img, cx - PUPIL.x * img.naturalWidth * z, cy - PUPIL.y * ih * z, img.naturalWidth * z, ih * z);
    const r = PUPIL.r * ih * z * .97;
    run('room', 0); if (!paused()) s.live = true;
    if (room.readyState > 1 && t > .08) {
      c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip();
      c.globalAlpha = part(t, .08, .4);
      const q = Math.min(1, Math.max(.62 + .38 * ease(t), 2.06 * r / s.h, 2.06 * r / s.w)); // the room always fills the pupil
      c.translate(cx * (1 - q), cy * (1 - q)); c.scale(q, q); cover(s, room);
      c.restore();
      const g = c.createRadialGradient(cx, cy, r * .55, cx, cy, r * 1.01); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000');
      c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r * 1.01, 0, 7); c.fill();
    }
    return true;
  },
  // out of the nerve: a brain with rooms inside; through one of its doors to the wall, and the wall opens
  brain(s, p) { const w = part(p, 7.35, 7.8); if (w) { fire(s, w, 'gate', 'ear'); return true; } return reel(s, p, ['mind', 'wall', 'gate']); },
  // an ear with a meeting in it; behind it is a room full of people
  voice(s, p) { const w = part(p, 5.05, 5.5); if (w) { fire(s, w, 'talk', 'rope'); return true; } return reel(s, p, ['ear', 'talk']); },
  // a rope, and what it is made of
  muscle(s, p) { const w = part(p, 4.95, 5.4); if (w) { fire(s, w, 'crew', 'palmtop'); return true; } return reel(s, p, ['rope', 'crew']); },
  // a studio on the palm; at the desk are the same hands, under the same light
  hand(s, p) {
    const kid = Math.min(part(p, 3.85, 4.1), 1 - part(p, 4.75, 5)); // for a moment it is the first room again
    const done = reel(s, p, ['palmtop', 'desk']);
    if (kid) { run('desk', 1 - kid); rest(s, 'kid', 1, (i) => cover(s, i)); const v = run('kid', kid); if (v.readyState < 2) v.want = 0; }
    return done;
  },
};
const NEEDS = Object.fromEntries(Object.entries(FLY).map(([k, v]) => [k, v.map((c) => c[0])]));
const AHEAD = { sight: ['back'], brain: ['ear'], voice: ['ear', 'rope'], muscle: ['rope', 'palmtop'], hand: ['palmtop', 'kid'] };

/* ---------- Scroll ---------- */

const screens = (s) => s.root.offsetHeight / s.h - 1;
const films = [...document.querySelectorAll('[data-film]')].map((root) => {
  const canvas = root.querySelector('canvas');
  return {
    root, canvas, name: root.dataset.film, c: canvas.getContext('2d', { alpha: false }), p: null, w: 0, h: 0, near: false, under: Boolean(root.nextElementSibling?.matches('[data-film]')),
    beats: [...root.querySelectorAll('[data-in]')].map((el) => ({ el, a: +el.dataset.in, b: +(el.dataset.out || 99) })),
    stops: (root.dataset.stops || '').split(' ').filter(Boolean).map(Number),
  };
});

const measure = () => {
  for (const s of films) {
    const d = Math.min(devicePixelRatio || 1, tall ? 2.5 : 1.75);
    s.w = s.canvas.clientWidth; s.h = s.canvas.clientHeight;
    s.canvas.width = Math.round(s.w * d); s.canvas.height = Math.round(s.h * d);
    s.c.setTransform(d, 0, 0, d, 0, 0); s.c.imageSmoothingQuality = 'high'; s.dirty = true;
  }
  wake();
};

// Winds the flight video of the current stretch to the scroll position. One seek at a time, always to the latest place.
const wind = (s) => {
  const seg = !tall && !calm && FLY[s.name].find(([, a, b]) => s.p >= a && s.p < b);
  if (!seg) return false;
  const [clip, a, b] = seg, v = loop(clip), t = (s.p - a) / (b - a);
  if (v.readyState < 1 || !v.duration) return false;
  const goal = Math.min(v.duration - .04, t * v.duration), off = Math.abs(v.currentTime - goal);
  if (off > .02 && !v.seeking) v.currentTime = goal;
  if (Math.abs((v.at ?? -9) - goal) < .7) v.want = 1; // the picture it holds is close enough; otherwise the frame on the canvas shows
  return off > .02;
};

let running = false;
const tick = () => {
  let again = false;
  for (const v of Object.values(loops)) v.want = null;
  for (const s of films) {
    if (!s.near) continue;
    const box = s.root.getBoundingClientRect(), goal = Math.max(0, -box.top / s.h);
    if (calm) s.p = s.stops.reduce((m, v) => Math.abs(v - goal) < Math.abs(m - goal) ? v : m, 0);
    else { s.p = s.p === null ? goal : s.p + (goal - s.p) * .22; if (Math.abs(goal - s.p) < .0008) s.p = goal; else again = true; }
    // Each film lies under the one before it, already in place, and takes over the moment the flash is done.
    if (s.under) { const gone = !calm && box.bottom <= s.h + 1; s.root.style.visibility = gone ? 'hidden' : ''; if (gone) for (const b of s.beats) b.el.style.visibility = 'hidden'; if (gone) continue; }
    const seen = box.top < innerHeight && box.bottom > 0;
    s.live = false;
    if (seen && s.w) { s.c.globalAlpha = 1; if (SCENES[s.name](s, s.p)) s.root.classList.add('is-ready'); }
    if (seen && wind(s)) again = true;
    for (const b of s.beats) {
      const o = Math.min(b.a <= 0 ? 1 : part(s.p, b.a, b.a + .22), 1 - part(s.p, b.b - .22, b.b));
      b.el.style.opacity = o; b.el.style.transform = calm ? '' : `translateY(${(s.p < (b.a + b.b) / 2 ? 1 : -1) * (1 - o) * 26}px)`;
      b.el.style.visibility = o > .01 ? 'visible' : 'hidden';
    }
    if (s.live && seen && !calm) again = true;
  }
  for (const [name, v] of Object.entries(loops)) {
    const on = v.want !== null, show = v.want || 0;
    if (v.shown !== show) v.style.opacity = v.shown = show;
    if (FLIGHT.has(name)) { if (!on && !v.paused) v.pause(); continue; } // the scroll winds these
    if (on && v.off !== false) v.currentTime = 0; // starts on the frame the flight ended with
    v.off = !on;
    if (on && !paused()) { if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause();
  }
  if (again) requestAnimationFrame(tick); else running = false;
};
function wake() { if (!running) { running = true; requestAnimationFrame(tick); } }

// Video first (the film needs it), then the frames for scrolling by hand, chapter by chapter.
const settled = (v) => v.readyState > 3 || v.error ? 0 : new Promise((ok) => { v.addEventListener('canplaythrough', ok, { once: true }); v.addEventListener('error', ok, { once: true }); setTimeout(ok, 15000); });
let filling = false;
const fill = async () => {
  if (filling) return;
  filling = true;
  for (;;) {
    const here = films.filter((s) => s.near), line = thin ? here : [...here, ...films];
    const film = line.find((s) => !s.filled); if (!film) break;
    film.filled = true;
    AHEAD[film.name].forEach(still);
    if (!calm) for (const n of LOOPS[film.name].filter((n) => !tall || !FLIGHT.has(n))) await settled(loop(n));
    for (const n of NEEDS[film.name]) await load(n);
  }
  filling = false;
};
const watch = new IntersectionObserver((list) => {
  for (const e of list) {
    const s = films.find((f) => f.root === e.target);
    s.near = e.isIntersecting;
    if (s.near) AHEAD[s.name].forEach(still);
  }
  fill(); wake();
}, { rootMargin: '400% 0px' });

if (films.length) {
  films.forEach((s) => watch.observe(s.root));
  addEventListener('scroll', wake, { passive: true });
  const size = new ResizeObserver(measure); films.forEach((s) => size.observe(s.canvas)); // a phone can open the page at a passing size
  measure();
  document.addEventListener('click', (e) => { if (e.target.closest('.motion-toggle')) setTimeout(wake); });
}
