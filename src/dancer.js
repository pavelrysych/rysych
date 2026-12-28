// The little robot in the footer: a pencil with a screen for a face, because everything on this page begins with a drawing.
// Its feet stay on the floor: the knees and the elbows are worked out from where the body, the feet and the hands are.
const root = document.querySelector('[data-dancer]');
if (root) {
  const $ = (n) => root.querySelector(`[data-d="${n}"]`), E = Object.fromEntries(['body', 'face', 'eyes', 'smile', 'side', 'legL', 'legR', 'armL', 'armR', 'shoeL', 'shoeR', 'handL', 'handR', 'floor'].map((n) => [n, $(n)]));
  const set = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); }, r = (x) => Math.round(x * 100) / 100;
  const PI = Math.PI, sin = Math.sin, cos = Math.cos, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), soft = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
  const snap = (b) => { const n = Math.floor(b), t = clamp((b - n) / .3); return n + 1 - (1 - t) ** 3 * cos(t * 5); }; // a robot moves in jerks and settles
  const FLOOR = 86, HIP = 62, LEG = 12.4, ARM = 10.4;
  // Two bones between a and b; the joint goes to the side k.
  const joint = (ax, ay, bx, by, l, k) => { const dx = bx - ax, dy = by - ay, d = Math.min(Math.hypot(dx, dy), 2 * l - .01), h = Math.sqrt(l * l - d * d / 4), m = Math.hypot(dx, dy) || 1; return [ax + dx / 2 - dy / m * h * k, ay + dy / 2 + dx / m * h * k]; };

  /* ---------- Moves. b: beats since the move began. Everything is measured from the middle of the floor. ---------- */
  const rest = () => ({ x: 0, y: 2, tilt: 0, turn: 0, fl: [-6, 0], fr: [6, 0], hl: [-17, 7], hr: [17, 7], happy: 0 });
  const MOVES = [
    [8, (b) => { // side to side, a step on every beat
      const s = -cos(b * PI), up = Math.abs(sin(b * PI)), left = Math.floor(b) % 2 === 0, lift = 4.6 * sin(clamp((b % 1) / .8) * PI);
      return { ...rest(), x: 3.6 * s, y: 4.2 - 3.4 * up, tilt: 5 * s, fl: [-7, left ? lift : 0], fr: [7, left ? 0 : lift], hl: [-14 - 3 * s, 2 - 9 * s], hr: [14 - 3 * s, 2 + 9 * s] };
    }],
    [8, (b) => { // hands up, knees twice as fast
      const s = sin(b * PI / 2);
      return { ...rest(), x: 3 * s, y: 3.6 - 2.6 * cos(b * 2 * PI), tilt: 8 * s, fl: [-8, 0], fr: [8, 0], hl: [-19 + 2 * s, -15 - 3 * s - 2 * cos(b * 2 * PI)], hr: [19 + 2 * s, -15 + 3 * s - 2 * cos(b * 2 * PI)], happy: 1 };
    }],
    [8, (b) => { // the robot: right angles, one jerk on every beat
      const j = snap(b), s = cos(j * PI);
      return { ...rest(), x: 1.6 * s, y: 3 + .8 * s, tilt: -6 * s, turn: .5 * s, fl: [-8, 0], fr: [8, 0], hl: [-18, mix(-11, 12, (1 + s) / 2)], hr: [18, mix(12, -11, (1 + s) / 2)] };
    }],
    [4, (b) => { // a turn on the spot
      const t = soft(clamp(b / 3.4)), a = t * 2 * PI;
      return { ...rest(), y: 3 - 2.4 * Math.abs(sin(b * PI)), turn: a, fl: [-6 * cos(a), 1.6 * Math.max(0, sin(a * 2))], fr: [6 * cos(a), 1.6 * Math.max(0, -sin(a * 2))], hl: [-13, -4], hr: [13, -4] };
    }],
    [4, (b) => { // two jumps
      const t = b % 2 / 2, fly = clamp((t - .3) / .45), h = 13 * 4 * fly * (1 - fly), dip = t < .3 ? 5 * sin(t / .3 * PI) : t > .75 ? 5 * sin((t - .75) / .25 * PI) : 0, up = soft(clamp((t - .18) / .2)) * (1 - soft(clamp((t - .74) / .2)));
      return { ...rest(), y: 2 + dip - h, fl: [-6 - 3 * fly * (1 - fly) * 4, h * 1.1], fr: [6 + 3 * fly * (1 - fly) * 4, h * 1.1], hl: [mix(-16, -19, up), mix(8, -17, up)], hr: [mix(16, 19, up), mix(8, -17, up)], happy: up };
    }],
  ];
  const TOTAL = MOVES.reduce((s, m) => s + m[0], 0), JOIN = .7; // beats in which one move turns into the next
  const blend = (p, q, t) => { const o = {}; for (const k in p) o[k] = Array.isArray(p[k]) ? p[k].map((v, i) => mix(v, q[k][i], t)) : mix(p[k], q[k], t); return o; };
  const pose = (beat) => {
    let b = beat % TOTAL, i = 0; while (b >= MOVES[i][0]) b -= MOVES[i++][0];
    const p = MOVES[i][1](b); if (b >= JOIN) return p;
    const w = MOVES[(i + MOVES.length - 1) % MOVES.length], q = w[1](w[0] + b); q.turn = Math.atan2(sin(q.turn), cos(q.turn)); return blend(q, p, soft(b / JOIN));
  };

  /* ---------- Drawing ---------- */
  const draw = (p, blink) => {
    const cx = 48 + p.x, hy = HIP + p.y, a = p.tilt * PI / 180, at = (x, y) => [cx + x * cos(a) - y * sin(a), hy + x * sin(a) + y * cos(a)]; // a point of the body, seen from the hips
    set(E.body, { transform: `translate(${r(cx)} ${r(hy)}) rotate(${r(p.tilt)})` });
    const c = cos(p.turn), s = sin(p.turn), wide = clamp(c, .001, 1);
    set(E.face, { transform: `translate(${r(12.6 * s)} 0) scale(${r(wide)} 1)`, opacity: c > .06 ? 1 : 0 }); set(E.side, { transform: `translate(${r(4.4 * s)} 0)` });
    set(E.eyes, { transform: `translate(0 -27) scale(1 ${r(p.happy > .5 ? .001 : blink)}) translate(0 27)` }); set(E.smile, { opacity: p.happy > .5 ? 1 : 0 });
    for (const [k, side] of [['L', -1], ['R', 1]]) {
      const [hx, h] = at(3.6 * side * Math.max(.35, Math.abs(c)), 0), f = p[k === 'L' ? 'fl' : 'fr'], fx = 48 + f[0], fy = FLOOR - 2.2 - Math.max(0, f[1]), [kx, ky] = joint(hx, h, fx, fy, LEG, -side);
      set(E[`leg${k}`], { d: `M${r(hx)} ${r(h)}L${r(kx)} ${r(ky)}L${r(fx)} ${r(fy)}` }); set(E[`shoe${k}`], { transform: `translate(${r(fx + 1.4 * side)} ${r(fy)}) rotate(${r(-side * Math.min(18, f[1] * 3))})` });
      const [sx, sy] = at(10.2 * side, -17), g = p[k === 'L' ? 'hl' : 'hr'], [gx, gy] = at(g[0], -17 + g[1]), d = Math.hypot(gx - sx, gy - sy), z = Math.min(1, (2 * ARM - .2) / d), wx = sx + (gx - sx) * z, wy = sy + (gy - sy) * z, [ex, ey] = joint(sx, sy, wx, wy, ARM, g[1] < 0 ? side : -side);
      set(E[`arm${k}`], { d: `M${r(sx)} ${r(sy)}L${r(ex)} ${r(ey)}L${r(wx)} ${r(wy)}` }); set(E[`hand${k}`], { cx: r(wx), cy: r(wy) });
    }
    const high = Math.max(0, Math.min(p.fl[1], p.fr[1])); set(E.floor, { rx: r(15 - high * .35), opacity: r(.16 - high * .006) });
  };

  const BPM = 116, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false, running = false, clock = 0, last = 0;
  const stopped = () => calm || document.querySelector('.motion-toggle.is-paused');
  const step = (now) => {
    if (!seen || stopped()) { running = false; return; }
    clock += Math.min(50, now - last || 16) / 1000; last = now;
    const t = clock % 3.7; draw(pose(clock * BPM / 60), t < .16 ? Math.abs(t - .08) / .08 : 1); requestAnimationFrame(step);
  };
  const start = () => { if (!running && seen && !stopped()) { running = true; last = performance.now(); requestAnimationFrame(step); } };
  draw(pose(8.5), 1);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; start(); }).observe(root);
  document.addEventListener('click', (e) => { if (e.target.closest('.motion-toggle')) setTimeout(start); });
  root.pose = (beat, blink = 1) => draw(pose(beat), blink); // for looking at single moments
}
