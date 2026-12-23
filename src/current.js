// Electricity, drawn. bolt() is one arc.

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
