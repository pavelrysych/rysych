/* How I work: the same people, drawn as points, rearranged by each step of the method. */
(() => {
  const root = document.querySelector('[data-flow]');
  if (!root) return;
  const canvas = root.querySelector('canvas'), g = canvas.getContext('2d');
  const steps = [...root.querySelectorAll('[data-flow-step]')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = still.matches, W = 0, H = 0, D = 1, seen = false, clock = 0, prev = 0, at = 0;
  try { if (localStorage.getItem('motion') === 'paused') paused = true; } catch { /* storage blocked */ }
  document.addEventListener('motionchange', (e) => { paused = e.detail.paused || still.matches; });
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const N = innerWidth < 860 ? 420 : 720;
  const P = Array.from({ length: N }, (_, i) => ({ i, a: rnd() * 6.2832, r: Math.sqrt(rnd()), u: rnd(), v: rnd(), w: rnd(), pick: i % 8 === 0 }));
  const cl = (x) => Math.min(1, Math.max(0, x)), es = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
  const mix = (a, b, k) => a + (b - a) * k;
  const col = Math.round(N * 0.75), ROW = 12;

  const states = [
    // 1. everyone, and the few worth winning
    (p, t, w, h, s) => {
      if (p.pick) { const r = s * 0.115 * Math.sqrt((p.i / 8 + 0.5) / (N / 8)), a = p.i * 0.3 + t * 0.12; return [w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 1, 2.1]; }
      const r = s * (0.2 + 0.27 * p.r), a = p.a + t * 0.025 * (0.4 + p.u);
      return [w / 2 + Math.cos(a) * r * 1.02, h / 2 + Math.sin(a) * r, 0.26 + 0.26 * p.u, 1.45];
    },
    // 2. seven small gates instead of one wall
    (p, t, w, h, s) => {
      const x = (p.u + t * (0.035 + 0.02 * p.w)) % 1, g7 = x * 7, near = Math.abs(g7 - Math.floor(g7) - 0.5) * 2;
      const open = 0.055 + 0.2 * (1 - near) ** 1.2;
      const e = Math.min(1, Math.min(x, 1 - x) * 12);
      return [w / 2 + (x - 0.5) * s * 0.98, h / 2 + (p.v - 0.5) * 2 * s * open * (0.55 + 0.45 * p.r), (0.35 + 0.65 * p.w) * e, 1.7];
    },
    // 3. three people around one core
    (p, t, w, h, s) => {
      if (p.u < 0.36) { const r = s * 0.12 * p.r, a = p.a + t * 0.25; return [w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 0.95, 1.7]; }
      const k = p.i % 3, b = -1.5708 + k * 2.0944, cx = w / 2 + Math.cos(b) * s * 0.3, cy = h / 2 + Math.sin(b) * s * 0.3 + s * 0.045;
      if (p.u < 0.52) { const q = (p.v + t * 0.09) % 1, f = p.w > 0.5 ? q : 1 - q; return [mix(cx, w / 2, 0.24 + f * 0.36) + (p.r - 0.7) * s * 0.03, mix(cy, h / 2, 0.24 + f * 0.36) + (p.w - 0.5) * s * 0.03, 0.55, 1.4]; }
      const a = p.a + t * 0.3 * (k === 1 ? -1 : 1), r = s * (0.068 + 0.012 * p.w);
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0.85, 1.6];
    },
    // 4. what a client cost, and what one costs now
    (p, t, w, h, s) => {
      const b = p.i < col, n = b ? p.i : p.i - col, gap = s * 0.86 / Math.ceil(col / ROW), c = n % ROW, y = Math.floor(n / ROW);
      return [w / 2 + (b ? -0.27 : 0.11) * s + (c - 5.5) * gap + (b ? 0 : s * 0.12), h / 2 + s * 0.4 - y * gap, b ? 0.34 : 1, b ? 1.6 : 2.2];
    },
  ];
  const labels = [
    (w, h, s) => [['Everyone an easy start attracts', w / 2, h / 2 + s * 0.5 + 4, 0.55], ['Traders who know what they need', w / 2, h / 2 - s * 0.145, 1]],
    (w, h, s) => Array.from({ length: 7 }, (_, i) => [String(i + 1), w / 2 + ((i + 0.5) / 7 - 0.5) * s * 0.98, h / 2 + s * 0.36, 0.7]).concat([['One long form, cut into seven short screens', w / 2, h / 2 + s * 0.44, 0.7]]),
    (w, h, s) => [['Claude', w / 2, h / 2 + s * 0.175, 1], ['Designer', w / 2, h / 2 - s * 0.36, 0.8], ['Developer', w / 2 + s * 0.26, h / 2 + s * 0.325, 0.8], ['Designer', w / 2 - s * 0.26, h / 2 + s * 0.325, 0.8]],
    (w, h, s) => [['Before', w / 2 - s * 0.27, h / 2 + s * 0.47, 0.6], ['Now', w / 2 + s * 0.23, h / 2 + s * 0.47, 1], ['−67%', w / 2 + s * 0.23, h / 2 + s * 0.06, 1, 1]],
  ];
  const size = () => {
    const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; D = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(W * D); canvas.height = Math.round(H * D);
  };
  const where = () => {
    const small = innerWidth < 860, mid = innerHeight * (small ? 0.74 : 0.5), mark = (r) => r.top + (small ? 90 : r.height / 2); let n = 0;
    steps.forEach((el, i) => { const r = el.getBoundingClientRect(); const c = mark(r); if (c < mid) { const next = steps[i + 1]?.getBoundingClientRect(); n = next ? i + cl((mid - c) / (mark(next) - c)) : i; } });
    return n;
  };
  const draw = (now) => {
    if (!seen) return;
    requestAnimationFrame(draw);
    if (Math.abs(canvas.clientWidth - W) > 1 || Math.abs(canvas.clientHeight - H) > 1) size();
    const dt = Math.max(0, Math.min(0.05, (now - prev) / 1000)); prev = now; if (!paused) clock += dt;
    at += (where() - at) * (still.matches ? 1 : 1 - Math.exp(-dt * 9));
    const i = Math.min(states.length - 2, Math.floor(at)), f = at - i, s = Math.min(W * 0.96, H * 0.82);
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    const gate = i === 0 ? es((f - 0.55) / 0.3) : i === 1 ? 1 - es((f - 0.2) / 0.3) : 0;
    if (gate > 0.01) {
      g.strokeStyle = `rgba(255,255,255,${0.4 * gate})`; g.lineWidth = 1; g.beginPath();
      for (let k = 0; k < 7; k++) { const x = Math.round(W / 2 + ((k + 0.5) / 7 - 0.5) * s * 0.98) + 0.5; for (const d of [-1, 1]) { g.moveTo(x, H / 2 + d * s * 0.085); g.lineTo(x, H / 2 + d * s * 0.3 * gate); } }
      g.stroke();
    }
    g.fillStyle = '#fff';
    for (const p of P) {
      const a = states[i](p, clock, W, H, s), b = states[i + 1](p, clock, W, H, s), k = es((f - 0.25 - p.w * 0.16) / 0.36), arc = Math.sin(Math.PI * k) * s * 0.07;
      g.globalAlpha = mix(a[2], b[2], k);
      g.beginPath(); g.arc(mix(a[0], b[0], k) + Math.cos(p.a) * arc, mix(a[1], b[1], k) + Math.sin(p.a) * arc, mix(a[3], b[3], k), 0, 6.2832); g.fill();
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    labels.forEach((L, n) => {
      const o = 1 - cl((Math.abs(at - n) - 0.12) / 0.16); if (o <= 0) return;
      L(W, H, s).forEach(([txt, x, y, al, big]) => { g.globalAlpha = al * o; g.font = big ? `400 ${Math.round(s * 0.115)}px Archivo, Arial` : `400 ${W < 500 ? 13 : 16}px Archivo, Arial`; g.letterSpacing = big ? '-4px' : '0px'; g.fillText(txt, x, y); });
    });
    g.globalAlpha = 1;
  };
  size();
  new IntersectionObserver(([e]) => { const on = e.isIntersecting; if (on && !seen) { seen = true; prev = performance.now(); requestAnimationFrame(draw); } else if (!on) seen = false; }, { rootMargin: '100px' }).observe(root);
})();
