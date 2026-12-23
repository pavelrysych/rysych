// Electricity, drawn. bolt() is one arc; [data-wire] is a line that the scroll sends down to the next chapter.

const jag = (x1, y1, x2, y2, rough) => {
  let pts = [[x1, y1], [x2, y2]], d = Math.hypot(x2 - x1, y2 - y1) * rough;
  while (d > 3 && pts.length < 260) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay) || 1, o = (Math.random() - .5) * d;
      out.push([(ax + bx) / 2 - (by - ay) / l * o, (ay + by) / 2 + (bx - ax) / l * o], pts[i]);
    }
    pts = out; d *= .54;
  }
  return pts;
};
const trace = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };

export const bolt = (c, x1, y1, x2, y2, { width = 2, colour = '#2f6bff', glow = '#5b93ff', rough = .22, forks = 2 } = {}) => {
  const pts = jag(x1, y1, x2, y2, rough), len = Math.hypot(x2 - x1, y2 - y1);
  c.save(); c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = glow; c.globalAlpha = .16; c.lineWidth = width * 7; trace(c, pts);
  c.globalAlpha = .3; c.lineWidth = width * 3; trace(c, pts);
  c.globalAlpha = 1; c.strokeStyle = colour; c.lineWidth = width; trace(c, pts);
  c.globalAlpha = .7; c.lineWidth = width * .5;
  for (let i = 0; i < forks; i++) {
    const [x, y] = pts[Math.floor(Math.random() * (pts.length - 1))], a = Math.atan2(y2 - y1, x2 - x1) + (Math.random() - .5) * 2.2, l = len * (.08 + Math.random() * .16);
    trace(c, jag(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, .3));
  }
  c.restore();
};

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wires = [...document.querySelectorAll('[data-wire]')].map((el) => ({ el, c: el.getContext('2d'), on: false, last: 0 }));
let going = false;
const draw = (now) => {
  let any = false;
  for (const w of wires) {
    if (!w.on) continue;
    any = true;
    if (now - w.last < 55) continue;
    w.last = now;
    const d = Math.min(devicePixelRatio || 1, 2), W = w.el.clientWidth, H = w.el.clientHeight;
    if (w.el.width !== Math.round(W * d) || w.el.height !== Math.round(H * d)) { w.el.width = Math.round(W * d); w.el.height = Math.round(H * d); }
    w.c.setTransform(d, 0, 0, d, 0, 0); w.c.clearRect(0, 0, W, H);
    const reach = calm ? 1 : Math.min(1, Math.max(0, (innerHeight * .82 - w.el.getBoundingClientRect().top) / H));
    if (reach < .02) continue;
    const y = 8 + (H - 20) * reach;
    if (calm) { w.c.fillStyle = '#2f6bff'; w.c.fillRect(W / 2 - 1, 8, 2, H - 20); continue; }
    if (Math.random() < .85) bolt(w.c, W / 2, 8, W / 2, y, { width: 1.8, rough: .1, forks: 3 });
    const g = w.c.createRadialGradient(W / 2, y, 0, W / 2, y, 26); g.addColorStop(0, '#fff'); g.addColorStop(.18, '#8fb4ff'); g.addColorStop(1, '#5b93ff00');
    w.c.fillStyle = g; w.c.fillRect(W / 2 - 26, y - 26, 52, 52);
  }
  if (any && !calm) requestAnimationFrame(draw); else going = false;
};
const eye = new IntersectionObserver((l) => { l.forEach((e) => { wires.find((w) => w.el === e.target).on = e.isIntersecting; }); if (!going) { going = true; requestAnimationFrame(draw); } });
wires.forEach((w) => eye.observe(w.el));
