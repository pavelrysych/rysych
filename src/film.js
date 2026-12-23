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

const COUNT = { nerve: 77, door: 77 }; // every other clip has 65 frames
const reels = {};
const picture = (src) => { const i = new Image(); i.decoding = 'async'; i.src = src; return i; };
const ready = (i) => i && i.complete && i.naturalWidth > 0;

// Coarse frames first, so an early scroll already has something to show.
const load = (name) => {
  if (reels[name]) return reels[name].done;
  const n = COUNT[name] || 65, order = [], seen = new Set();
  for (const step of calm ? [n - 1] : thin ? [16, 8, 4, 2] : [16, 8, 4, 2, 1]) for (let i = 0; i < n; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
  const reel = reels[name] = { frames: Array(n) };
  let next = 0;
  const pull = async () => {
    while (next < order.length) {
      const i = order[next++], img = picture(`${at}${name}-${set}-${i}.webp?v=2`);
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

// Phone: the camera flies into a white object until the inside fills the screen.
const dive = (s, img, t, k0, mid, right = false) => {
  const e = ease(part(t, .04, .42)), lo = s.w * k0 / 1920, hi = Math.max(s.h / 1080, s.w / 810), z = lo * (hi / lo) ** e;
  const w = img.naturalWidth * z, h = img.naturalHeight * z, x = s.w * .5 + (right ? (s.w * .5 - 960 * lo) * (1 - e) : 0) - w / 2, y = s.h * (.5 + (mid - .5) * (1 - e)) - h / 2;
  s.c.fillStyle = '#fff'; s.c.fillRect(0, 0, s.w, s.h); s.c.drawImage(img, x, y, w, h);
  if (y > 0) for (const [p, q] of [[y - 1, y + h * .14], [y + h + 1, y + h * .9]]) {
    const g = s.c.createLinearGradient(0, p, 0, q); g.addColorStop(0, '#fff'); g.addColorStop(1, '#fff0');
    s.c.fillStyle = g; s.c.fillRect(0, Math.min(p, q), s.w, Math.abs(q - p));
  }
};

// Wherever the camera rests, a 2.5K still replaces the frame.
const stills = {};
const still = (name) => { const i = stills[name] ||= picture(`${at}${name}-${set}.webp?v=2`); if (!ready(i)) i.onload ||= wake; return ready(i) ? i : null; };
const rest = (s, name, a, draw) => { const i = a > 0 && still(name); if (i) { s.c.globalAlpha = Math.min(1, a); draw(i); s.c.globalAlpha = 1; } };

// Living scenes: short loops, shown as real video above the canvas, each in its own stage.
const sharp = !tall && innerWidth * (devicePixelRatio || 1) > 1950 && !thin;
const loops = {};
const HOME = { room: 'sight', maze: 'brain', wall: 'brain', gate: 'brain', talk: 'voice', crew: 'muscle', desk: 'hand', kid: 'hand' };
const loop = (name) => {
  if (loops[name]) return loops[name];
  const v = loops[name] = document.createElement('video');
  v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.tabIndex = -1; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
  v.src = `${at}${name === 'kid' ? 'room' : name}-${sharp ? 'x' : set}.mp4?v=4`; v.addEventListener('loadeddata', wake);
  document.querySelector(`[data-film=${HOME[name]}] .film__stage`).append(v);
  return v;
};
const paused = () => calm || document.querySelector('.motion-toggle.is-paused');
const run = (name, show) => { const v = loop(name); v.want = show; return v; }; // show: opacity, or 0 when the canvas draws it
const live = (s, name, fallback, a = 1) => { if (fallback) cover(s, fallback); const v = run(name, a); if (v.readyState < 2) v.want = 0; };

const PUPIL = { x: tall ? .488 : .495, y: .481, r: .104 }; // centre, and radius as a share of the picture's height

// The brain seen from its labyrinth (p = 0) to the whole object (p = 1).
let organ;
const whole = () => { organ ||= picture(tall ? '/assets/part-brain-1200.webp' : '/assets/part-brain-2400.webp'); if (!ready(organ)) organ.onload ||= wake; return ready(organ) ? organ : null; };
const outOf = (s, img, p, back) => {
  const t = 1 - (1 - part(p, 0, 1)) ** 3, full = Math.max(s.w / img.naturalWidth, s.h / img.naturalHeight);
  const z = (tall ? s.w / img.naturalWidth * 1.85 : full * (.8 + .2 * back)) * (1 + 5.5 * (1 - t)), w = img.naturalWidth * z, h = img.naturalHeight * z;
  const x = s.w / 2 - (.44 + .06 * t) * w, y = s.h * (tall ? .42 : .43 + .07 * back) - (.43 + .07 * t) * h;
  s.c.drawImage(img, x, y, w, h);
  const near = still('maze'); // a close-up of its own, laid exactly over the same place
  if (near) {
    const box = [x + .30496 * w, y + .2951 * h, .26985 * w, .26961 * h], a = s.c.globalAlpha;
    s.c.drawImage(near, ...box);
    const v = p < .45 ? run('maze', 0) : null;
    if (v && !paused()) s.live = true;
    if (v && v.readyState > 1 && !calm) { s.c.globalAlpha = a * (1 - part(p, .12, .4)); s.c.drawImage(v, ...box); s.c.globalAlpha = a; }
  }
  return [x, y, w, h];
};

const SCENES = {
  // you → the shell comes off → his eye → a winter evening → through the television → up the nerve → the brain
  sight(s, q0) {
    const c = s.c, right = (i) => cover(s, i, tall ? .5 : .7, tall ? .5 : .7);
    if (q0 < 2.3) {
      const t = part(q0, .3, 1.7), img = frame('open', t);
      if (img) right(img);
      rest(s, 'hero', 1 - part(q0, .3, .36), right); rest(s, 'parts', part(q0, 1.68, 1.78), right);
      return Boolean(img || still('hero'));
    }
    const p = q0 - 2.2;
    if (p < 2.3) {
      const t = part(p, .1, 2.2), img = frame('eye', t), at = (i) => cover(s, i, tall ? .5 : .5 + .2 * (1 - t), tall ? .5 : .5 + .2 * (1 - t));
      if (img) at(img);
      rest(s, 'parts', 1 - part(p, .1, .16), at); rest(s, 'iris', part(p, 2.18, 2.28), at);
      return Boolean(img);
    }
    const room = loop('room');
    if (p < 3.4) {
      const t = part(p, 2.3, 3.4), k = 1 + 13 * t ** 2.6, img = still('iris') || frame('eye', 1);
      if (!img) return false;
      const z = Math.max(s.w / img.naturalWidth, s.h / img.naturalHeight) * k, ih = img.naturalHeight;
      const cx = s.w * (.5 + (PUPIL.x - .5) * (1 - t)), cy = s.h * .5 + (PUPIL.y - .5) * ih * z / k * (1 - t);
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
    }
    if (p < 5.4) { live(s, 'room', frame('tv', 0)); return true; }
    if (p < 7.2) {
      const t = part(p, 5.4, 7.2), img = frame('tv', t);
      if (img) cover(s, img);
      if (t < .06) live(s, 'room', null, 1 - t / .06);
      return true;
    }
    const on = (i) => cover(s, i, .5, .5, 1 + .25 * part(p, 9.3, 10.2) ** 2), img = frame('nerve', part(p, 7.2, 9.2)); if (img) on(img);
    rest(s, 'brain', part(p, 9.18, 9.3), on);
    if (p > 9) { // the node in the middle keeps firing
      const m = Math.min(s.w, s.h);
      for (let i = 0; i < 3; i++) { const a = Math.random() * 6.3; bolt(c, s.w / 2, s.h / 2, s.w / 2 + Math.cos(a) * m * .5, s.h / 2 + Math.sin(a) * m * .42, { width: 1.6, colour: '#cfe0ff', glow: '#4d86ff' }); }
      s.live = true;
    }
    const w = part(p, 9.8, 10.25);
    if (w) {
      const g = c.createRadialGradient(s.w / 2, s.h / 2, 0, s.w / 2, s.h / 2, Math.hypot(s.w, s.h) * (.05 + 1.1 * w));
      g.addColorStop(0, '#fff'); g.addColorStop(.6, `rgba(255,255,255,${clamp(w * 1.6)})`); g.addColorStop(1, `rgba(255,255,255,${w * w})`);
      c.fillStyle = g; c.fillRect(0, 0, s.w, s.h);
      const inside = whole(); // the labyrinth shows through the flash, so the screen is never blank
      if (inside) { c.globalAlpha = part(w, .45, 1); outOf(s, inside, 0, 0); c.globalAlpha = 1; }
    }
    return true;
  },
  // out of the brain, back in through its labyrinth, to the wall; the wall opens
  brain(s, at) {
    const c = s.c, p = Math.max(0, at - .6); // first we just watch them walk
    if (p < 1.9) {
      const img = whole(); if (!img) return false;
      c.fillStyle = '#fff'; c.fillRect(0, 0, s.w, s.h);
      const [x, y, w, h] = outOf(s, img, p, tall ? 0 : ease(part(p, 1.55, 1.9)));
      if (p > .5 && p < 1.6) { // thinking is visible from outside
        s.live = true;
        const on = [[.31, .42], [.37, .3], [.46, .23], [.56, .24], [.65, .33], [.705, .46], [.66, .6], [.55, .64]];
        const i = Math.floor(performance.now() / 420) % on.length, a = on[i], b = on[(i + 2) % on.length];
        if (performance.now() % 420 < 260) bolt(c, x + a[0] * w, y + a[1] * h, x + b[0] * w, y + b[1] * h, { width: 1.8 });
      }
      return true;
    }
    if (p < 4.1) {
      const t = part(p, 1.9, 3.2), img = frame('maze', t); if (!img) return false;
      if (tall) dive(s, img, t, 1.85, .42); else cover(s, img);
      rest(s, 'wall', part(p, 3.18, 3.3), (i) => cover(s, i));
      if (t >= 1) live(s, 'wall');
      return true;
    }
    const img = frame('door', part(p, 4.1, 5.6)); if (!img) return false;
    cover(s, img);
    if (p > 5.6) live(s, 'gate');
    return true;
  },
  // the ear and the mouth leave the body; behind the mouth is a room full of people
  voice(s, p) {
    if (p < 2.2) {
      const t = part(p, .1, 1.5), img = frame('organs', t); if (!img) return false;
      const e = ease(part(t, .72, 1)) * (1 - ease(part(p, 1.9, 2.2)));
      const [x, y, w, h] = tall ? turn(s, img, t, 1.16, .42, .36) : step(s, img, e);
      if (!tall && t >= 1) { const i = still('voice'); if (i) step(s, i, e); }
      if (t >= 1) { // the talk goes on
        s.live = true;
        const n = performance.now();
        if (n % 1500 < 700) for (const k of [.44, .5, .55]) bolt(s.c, x + .625 * w, y + .53 * h, x + (.4 + .02 * Math.sin(n / 90 + k * 40)) * w, y + k * h, { width: 1.5, rough: .16, forks: 1 });
      }
      return true;
    }
    const t = part(p, 2.2, 3.5), img = frame('stage', t); if (!img) return false;
    if (t < 1) { if (tall) dive(s, img, t, 1.16, .42); else cover(s, img); } else live(s, 'talk', img);
    return true;
  },
  // the muscle leaves the arm, contracts, and we go in to the people who pull
  muscle(s, p) {
    if (p < 1.7) { const t = part(p, .1, 1.5), img = frame('lift', t); if (!img) return false; if (tall) turn(s, img, t, 1.02 * 1920 / 810, .4); else cover(s, img); return true; }
    if (p < 2.9) { const img = frame('muscle', part(p, 1.7, 2.7)); if (!img) return false; if (tall) fit(s, img, 1.02, .5, .4); else cover(s, img); return true; }
    const t = part(p, 2.9, 4.2), img = frame('crew', t); if (!img) return false;
    if (t < 1) { if (tall) dive(s, img, t, 1.02 * 1920 / 810, .4); else cover(s, img); } else live(s, 'crew', img);
    return true;
  },
  // sparks build the studio on the palm; at the desk are the same hands, under the same light
  hand(s, p) {
    if (p < 1.9) {
      const t = part(p, .1, 1.3), img = frame('hand', t); if (!img) return false;
      if (tall) fit(s, img, 1.08, 1, .56); else { cover(s, img); rest(s, 'palm', part(p, 1.28, 1.4), (i) => cover(s, i)); }
      return true;
    }
    const t = part(p, 1.9, 3.2), img = frame('desk', t); if (!img) return false;
    if (t < 1) { if (tall) dive(s, img, t, 1.08, .56, true); else cover(s, img); return true; }
    const kid = Math.min(part(p, 4, 4.25), 1 - part(p, 4.85, 5.1)); // for a moment it is the first room again
    live(s, 'desk', img, 1 - kid);
    if (kid) { rest(s, 'kid', 1, (i) => cover(s, i)); const v = run('kid', kid); if (v.readyState < 2) v.want = 0; }
    
    return true;
  },
};
const NEEDS = { sight: ['open', 'eye', 'tv', 'nerve'], brain: ['maze', 'door'], voice: ['organs', 'stage'], muscle: ['lift', 'muscle', 'crew'], hand: ['hand', 'desk'] };
const AHEAD = { sight: ['hero', 'parts', 'iris', 'brain', 'maze'], brain: ['wall', 'maze'], voice: tall ? [] : ['voice'], muscle: [], hand: tall ? ['kid'] : ['palm', 'kid'] };
const LOOPS = { sight: ['room', 'maze'], brain: ['maze', 'wall', 'gate'], voice: ['talk'], muscle: ['crew'], hand: ['desk', 'kid'] };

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
  for (const v of Object.values(loops)) v.want = null;
  for (const s of films) {
    if (!s.near) continue;
    const box = s.root.getBoundingClientRect(), goal = Math.max(0, -box.top / s.h);
    if (calm) s.p = s.stops.reduce((m, v) => Math.abs(v - goal) < Math.abs(m - goal) ? v : m, 0);
    else { s.p = s.p === null ? goal : s.p + (goal - s.p) * .22; if (Math.abs(goal - s.p) < .0008) s.p = goal; else again = true; }
    // The brain film lies under the first one, already in place, and takes over the moment the flash is done.
    if (s.name === 'sight') { const over = !calm && box.bottom <= s.h + 1; s.root.style.visibility = over ? 'hidden' : ''; if (over) for (const b of s.beats) b.el.style.visibility = 'hidden'; }
    const seen = box.top < innerHeight && box.bottom > 0;
    s.live = false;
    if (seen && s.w) { s.c.globalAlpha = 1; if (SCENES[s.name](s, s.p)) s.root.classList.add('is-ready'); }
    for (const b of s.beats) {
      const o = Math.min(b.a <= 0 ? 1 : part(s.p, b.a, b.a + .22), 1 - part(s.p, b.b - .22, b.b));
      b.el.style.opacity = o; b.el.style.transform = calm ? '' : `translateY(${(s.p < (b.a + b.b) / 2 ? 1 : -1) * (1 - o) * 26}px)`;
      b.el.style.visibility = o > .01 ? 'visible' : 'hidden';
    }
    if (s.live && seen && !calm) again = true;
  }
  for (const v of Object.values(loops)) {
    const on = v.want !== null, show = v.want || 0;
    if (on && v.off !== false) v.currentTime = 0; // starts on the frame the flight ended with
    v.off = !on;
    v.style.opacity = show; v.style.zIndex = show ? 1 : -1;
    if (on && !paused()) { if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause();
  }
  if (again) requestAnimationFrame(tick); else running = false;
};
function wake() { if (!running) { running = true; requestAnimationFrame(tick); } }

// One clip at a time: first what the reader is at, then the rest of the story in order, before it is needed.
let filling = false;
const fill = async () => {
  if (filling) return;
  filling = true;
  for (;;) {
    const here = films.filter((s) => s.near), rest = thin ? [] : films, next = [...here, ...rest].flatMap((s) => NEEDS[s.name]).find((n) => !reels[n]);
    if (!next) break;
    await load(next);
  }
  filling = false;
};
const watch = new IntersectionObserver((list) => {
  for (const e of list) {
    const s = films.find((f) => f.root === e.target);
    s.near = e.isIntersecting;
    if (s.near) { if (s.name === 'sight') whole(); AHEAD[s.name].forEach(still); LOOPS[s.name].forEach(loop); }
  }
  fill(); wake();
}, { rootMargin: '400% 0px' });

if (films.length) {
  films.forEach((s) => watch.observe(s.root));
  addEventListener('scroll', wake, { passive: true });
  let width = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== width || !tall) { width = innerWidth; measure(); } });
  measure();
}
