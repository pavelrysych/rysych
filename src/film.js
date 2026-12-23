// The story: one signal travels through the body. Scroll drives the camera.
// Each [data-film] section is tall; its stage is pinned and a canvas draws the frame for the scroll position.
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

const COUNT = { open: 65, eye: 65, tv: 65, nerve: 77, organs: 65, lift: 65, muscle: 65, hand: 65 };
const reels = {};
const picture = (src) => { const i = new Image(); i.decoding = 'async'; i.src = src; return i; };
const ready = (i) => i && i.complete && i.naturalWidth > 0;

// Coarse frames first, so an early scroll already has something to show.
const load = (name) => {
  if (reels[name]) return reels[name].done;
  const n = COUNT[name], order = [], seen = new Set();
  for (const step of calm ? [n - 1] : thin ? [16, 8, 4, 2] : [16, 8, 4, 2, 1]) for (let i = 0; i < n; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
  const reel = reels[name] = { frames: Array(n) };
  let next = 0;
  const pull = async () => {
    while (next < order.length) {
      const i = order[next++], img = picture(`${at}${name}-${set}-${i}.webp?v=1`);
      await img.decode().catch(() => {});
      reel.frames[i] = img;
      wake();
    }
  };
  reel.done = Promise.all(Array.from({ length: 6 }, pull));
  return reel.done;
};
const frame = (name, t) => {
  const f = reels[name]?.frames;
  if (!f) return null;
  const want = Math.round(clamp(t) * (f.length - 1));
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
// White scenes on a phone: the whole object, with the edges of the picture faded into the page.
const fit = (s, img, k, fx, mid) => {
  const z = s.w / img.naturalWidth * k, w = img.naturalWidth * z, h = img.naturalHeight * z, x = (s.w - w) * fx, y = s.h * mid - h / 2;
  s.c.fillStyle = '#fff'; s.c.fillRect(0, 0, s.w, s.h);
  s.c.drawImage(img, x, y, w, h);
  for (const [a, b] of [[y - 1, y + h * .14], [y + h + 1, y + h * .9]]) {
    const g = s.c.createLinearGradient(0, a, 0, b); g.addColorStop(0, '#fff'); g.addColorStop(1, '#fff0');
    s.c.fillStyle = g; s.c.fillRect(0, Math.min(a, b), s.w, Math.abs(b - a));
  }
};

// On a phone an organ scene starts as a full-screen portrait and settles into the whole object on white.
const turn = (s, img, t, end, mid, from = .5) => {
  const e = ease(part(t, from, from + .33)), iw = img.naturalWidth, ih = img.naturalHeight, full = Math.max(s.h / ih, s.w / iw);
  const z = full + (s.w * end / iw - full) * e, w = iw * z, h = ih * z, fx = .708 - .208 * ease(part(t, .22, .5)), y = s.h * (.5 + (mid - .5) * e) - h / 2;
  s.c.fillStyle = '#fff'; s.c.fillRect(0, 0, s.w, s.h);
  const x = clamp(s.w / 2 - fx * w, Math.min(0, s.w - w), Math.max(0, s.w - w));
  s.c.drawImage(img, x, y, w, h);
  if (e > 0) for (const [p, q] of [[y - 1, y + h * .14], [y + h + 1, y + h * .9]]) {
    const g = s.c.createLinearGradient(0, p, 0, q); g.addColorStop(0, '#fff'); g.addColorStop(1, '#fff0');
    s.c.fillStyle = g; s.c.fillRect(0, Math.min(p, q), s.w, Math.abs(q - p));
  }
  return [x, y, w, h];
};

// On a wide screen it takes a step back to make room for the title.
const step = (s, img, e) => {
  const k = 1 - .2 * e, ox = s.w / 2 * (1 - k), oy = s.h * .03 * e;
  s.c.fillStyle = '#fff'; s.c.fillRect(0, 0, s.w, s.h);
  s.c.save(); s.c.translate(ox, oy); s.c.scale(k, k); const [x, y, w, h] = cover(s, img); s.c.restore();
  return [ox + x * k, oy + y * k, w * k, h * k];
};

const iris = { img: null };
const room = document.querySelector('[data-room]');
const PUPIL = { x: tall ? .488 : .495, y: .481, r: .104 }; // centre, and radius as a share of the picture's height

const SCENES = {
  // you → his eye → a winter evening in 2001 → through the television → up the nerve → the brain
  sight(s, q0) {
    const c = s.c;
    if (q0 < 2.2) { // the shell comes off
      const img = frame('open', part(q0, .3, 1.7));
      if (img) cover(s, img, tall ? .5 : .7, tall ? .5 : .7);
      return Boolean(img);
    }
    const p = q0 - 2.2;
    if (p < 2.3) {
      const t = part(p, .1, 2.3), img = frame('eye', t);
      if (img) cover(s, img, tall ? .5 : .5 + .2 * (1 - t), tall ? .5 : .5 + .2 * (1 - t));
      return Boolean(img);
    }
    if (p < 3.4) {
      const t = part(p, 2.3, 3.4), k = 1 + 13 * t ** 2.6, img = ready(iris.img) ? iris.img : frame('eye', 1);
      if (!img) return false;
      const z = Math.max(s.w / img.naturalWidth, s.h / img.naturalHeight) * k, ih = img.naturalHeight;
      const cx = s.w * (.5 + (PUPIL.x - .5) * (1 - t)), cy = s.h * .5 + (PUPIL.y - .5) * ih * z / k * (1 - t);
      c.drawImage(img, cx - PUPIL.x * img.naturalWidth * z, cy - PUPIL.y * ih * z, img.naturalWidth * z, ih * z);
      const r = PUPIL.r * ih * z * .97;
      if (room.readyState > 1 && t > .08) {
        c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip();
        c.globalAlpha = part(t, .08, .4);
        const q = Math.min(1, Math.max(.62 + .38 * ease(t), 2.06 * r / s.h, 2.06 * r / s.w)); // the room always fills the pupil
        c.translate(cx * (1 - q), cy * (1 - q)); c.scale(q, q); cover(s, room, tall ? .5 : .5);
        c.restore();
        const g = c.createRadialGradient(cx, cy, r * .55, cx, cy, r * 1.01); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000');
        c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r * 1.01, 0, 7); c.fill();
      }
      return true;
    }
    if (p < 5.4) {
      if (room.readyState > 1) cover(s, room); else { const i = frame('tv', 0); if (i) cover(s, i); }
      return true;
    }
    if (p < 7.2) {
      const t = part(p, 5.4, 7.2), img = frame('tv', t);
      if (img) cover(s, img);
      if (t < .06 && room.readyState > 1) { c.globalAlpha = 1 - t / .06; cover(s, room); c.globalAlpha = 1; }
      return true;
    }
    const img = frame('nerve', part(p, 7.2, 9.3)); if (img) cover(s, img, .5, .5, 1 + .25 * part(p, 9.3, 10.2) ** 2, .5);
    if (p > 9) { // the node in the middle keeps firing
      const m = Math.min(s.w, s.h);
      for (let i = 0; i < 3; i++) { const a = Math.random() * 6.3; bolt(c, s.w / 2, s.h / 2, s.w / 2 + Math.cos(a) * m * .5, s.h / 2 + Math.sin(a) * m * .42, { width: 1.6, colour: '#cfe0ff', glow: '#4d86ff' }); }
      s.live = true;
    }
    const w = part(p, 9.75, 10.2);
    if (w) {
      const g = c.createRadialGradient(s.w / 2, s.h / 2, 0, s.w / 2, s.h / 2, Math.hypot(s.w, s.h) * (.05 + 1.1 * w));
      g.addColorStop(0, '#fff'); g.addColorStop(.6, `rgba(255,255,255,${clamp(w * 1.6)})`); g.addColorStop(1, `rgba(255,255,255,${w * w})`);
      c.fillStyle = g; c.fillRect(0, 0, s.w, s.h);
    }
    return true;
  },
  // out of the brain, back into the white room
  brain(s, p) {
    const img = s.still ||= picture(tall ? '/assets/part-brain-1200.webp' : '/assets/part-brain-2400.webp');
    if (!ready(img)) { img.onload = wake; return false; }
    const c = s.c, t = 1 - (1 - part(p, 0, 1.1)) ** 3, base = tall ? s.w / img.naturalWidth * 1.85 : Math.min(s.w / img.naturalWidth, s.h * .92 / img.naturalHeight);
    const z = base * (1 + 5.5 * (1 - t)), fx = .44 + (.5 - .44) * t, fy = .43 + .06 * t, w = img.naturalWidth * z, h = img.naturalHeight * z;
    const x = s.w / 2 - fx * w, y = s.h * (tall ? .42 : .47) - fy * h;
    c.fillStyle = '#fff'; c.fillRect(0, 0, s.w, s.h);
    c.globalAlpha = part(p, 0, .3); c.drawImage(img, x, y, w, h); c.globalAlpha = 1;
    if (p > .5) { // thinking is visible from outside
      s.live = true;
      const on = [[.31, .42], [.37, .3], [.46, .23], [.56, .24], [.65, .33], [.705, .46], [.66, .6], [.55, .64]];
      const i = Math.floor(performance.now() / 420) % on.length, a = on[i], b = on[(i + 2) % on.length];
      if (performance.now() % 420 < 260) bolt(c, x + a[0] * w, y + a[1] * h, x + b[0] * w, y + b[1] * h, { width: 1.8 });
    }
    return true;
  },
  voice(s, p) {
    const t = part(p, .15, 1.9), img = frame('organs', t); if (!img) return false;
    const [x, y, w, h] = tall ? turn(s, img, t, 1.16, .42, .36) : step(s, img, ease(part(t, .72, 1)));
    if (t >= 1) { // the talk goes on
      s.live = true;
      const n = performance.now();
      if (n % 1500 < 700) for (const k of [.44, .5, .55]) bolt(s.c, x + .625 * w, y + .53 * h, x + (.4 + .02 * Math.sin(n / 90 + k * 40)) * w, y + k * h, { width: 1.5, rough: .16, forks: 1 });
    }
    return true;
  },
  muscle(s, p) {
    if (p < 1.9) { const t = part(p, .15, 1.9), img = frame('lift', t); if (!img) return false; if (tall) turn(s, img, t, 1.02 * 1920 / 810, .4); else cover(s, img); return true; }
    const img = frame('muscle', part(p, 2.1, 3.6)); if (!img) return false;
    if (tall) fit(s, img, 1.02, .5, .4); else cover(s, img); return true;
  },
  hand(s, p) {
    const img = frame('hand', part(p, .2, 1.8)); if (!img) return false;
    if (tall) fit(s, img, 1.08, 1, .56); else cover(s, img, 1, 1); return true;
  },
};
const NEEDS = { sight: ['open', 'eye', 'tv', 'nerve'], brain: [], voice: ['organs'], muscle: ['lift', 'muscle'], hand: ['hand'] };

/* ---------- Scroll ---------- */

const films = [...document.querySelectorAll('[data-film]')].map((root) => {
  const canvas = root.querySelector('canvas');
  return {
    root, canvas, name: root.dataset.film, c: canvas.getContext('2d', { alpha: false }), p: null, w: 0, h: 0, near: false,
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

let running = false;
const tick = () => {
  let again = false;
  for (const s of films) {
    if (!s.near) continue;
    const box = s.root.getBoundingClientRect(), goal = Math.max(0, -box.top / s.h);
    if (calm) s.p = s.stops.reduce((m, v) => Math.abs(v - goal) < Math.abs(m - goal) ? v : m, 0);
    else { s.p = s.p === null ? goal : s.p + (goal - s.p) * .22; if (Math.abs(goal - s.p) < .0008) s.p = goal; else again = true; }
    const seen = box.top < innerHeight && box.bottom > 0;
    s.live = false;
    if (seen && s.w) { s.c.globalAlpha = 1; if (SCENES[s.name](s, s.p)) s.root.classList.add('is-ready'); }
    if (s.name === 'sight') {
      const inside = seen && s.p > 4.4 && s.p < 7.8;
      if (inside && !calm && !document.querySelector('.motion-toggle.is-paused')) { if (room.paused) room.play().catch(() => {}); again = true; } else if (!room.paused) room.pause();
    }
    for (const b of s.beats) {
      const o = Math.min(b.a <= 0 ? 1 : part(s.p, b.a, b.a + .22), 1 - part(s.p, b.b - .22, b.b));
      b.el.style.opacity = o; b.el.style.transform = calm ? '' : `translateY(${(s.p < (b.a + b.b) / 2 ? 1 : -1) * (1 - o) * 26}px)`;
      b.el.style.visibility = o > .01 ? 'visible' : 'hidden';
    }
    if (s.live && seen && !calm) again = true;
  }
  if (again) requestAnimationFrame(tick); else running = false;
};
function wake() { if (!running) { running = true; requestAnimationFrame(tick); } }

// Frames load when their chapter is two screens away; the first film loads at once, in story order.
const watch = new IntersectionObserver((list) => {
  for (const e of list) {
    const s = films.find((f) => f.root === e.target);
    s.near = e.isIntersecting;
    if (s.near) (async () => { for (const n of NEEDS[s.name]) await load(n); })();
  }
  wake();
}, { rootMargin: '200% 0px' });

if (films.length) {
  iris.img = picture(`${at}iris-${set}.webp?v=1`);
  room.src = `${at}room-${set}.mp4?v=1`;
  films.forEach((s) => watch.observe(s.root));
  addEventListener('scroll', wake, { passive: true });
  let width = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== width || !tall) { width = innerWidth; measure(); } });
  measure();
}
