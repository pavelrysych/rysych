// The homepage object: one screen, one knob, a ring of 100 lamps. Each click of the knob repairs one fault.
// Source. Build: npx esbuild src/device.js --bundle --minify --format=esm --outfile=device.js  (needs `three`)
import * as T from 'three';

const root = document.querySelector('[data-device]');
const hero = root.closest('.knob');
const slider = root.querySelector('[role="slider"]');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- The story: five positions, an illustration rather than data ---------- */
const STEPS = [
  { kept: 18, line: 'This sign-up loses 82 of 100 people.', note: 'Turn the knob to fix it.' },
  { kept: 44, line: 'Ask for 4 things, not 14.', note: 'Now it loses 56.' },
  { kept: 62, line: 'One question at a time.', note: 'Now it loses 38.' },
  { kept: 70, line: 'Say what the button does.', note: 'Now it loses 30.' },
  { kept: 78, line: 'Make the wait feel short.', note: 'Now it loses 22. I do this to real products.' },
];
let step = 0;

/* ---------- Screen: a form drawn on a canvas, every part easing to its place ---------- */
const W = 1200, H = 1000;
const paper = document.createElement('canvas');
paper.width = W; paper.height = H;
const c = paper.getContext('2d');
const NAMES = ['First name', 'Last name', 'Email', 'Confirm email', 'Password', 'Confirm password', 'Phone', 'Date of birth', 'Country', 'City', 'Street address', 'Postcode', 'Company', 'How did you hear about us?'];
const parts = {};
const place = (s) => {
  const t = {};
  const f = (n, x, y, w, h, size, a = 1) => { t[n] = { x, y, w, h, size, a }; };
  if (s === 0) NAMES.forEach((n, i) => f(n, 90 + (i % 2) * 525, 190 + Math.floor(i / 2) * 96, 495, 44, 23));
  else if (s === 1) ['First name', 'Email', 'Password', 'Country'].forEach((n, i) => f(n, 250, 245 + i * 142, 700, 78, 29));
  else f('Email', 200, 440, 800, 128, 40, s === 4 ? 0 : 1);
  t.title = { x: [90, 250, 200, 200, 200][s], y: [130, 175, 345, 345, 345][s], size: [44, 56, 78, 78, 78][s], a: s === 4 ? 0 : 1, w: 0, h: 0 };
  t.go = { x: [90, 250, 200, 200, 200][s], y: [868, 822, 622, 622, 622][s], w: [1020, 700, 800, 800, 800][s], h: [58, 84, 128, 128, 128][s], size: [24, 30, 42, 42, 42][s], a: s === 4 ? 0 : 1, ink: s > 2 ? 0 : 158 };
  t.bar = { x: 200, y: 215, w: 800, h: 14, size: 0, a: s === 2 || s === 3 ? 1 : 0 };
  t.wait = { x: 0, y: 0, w: 0, h: 0, size: 0, a: s === 4 ? 1 : 0 };
  return t;
};
let goal = place(0);
const KEYS = [...NAMES, 'title', 'go', 'bar', 'wait'];
KEYS.forEach((k) => { parts[k] = { ink: 158, ...(goal[k] || { x: 90, y: 200, w: 495, h: 44, size: 23, a: 0 }) }; });
const box = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
let clock = 0;
const type = (size, weight = 500) => { c.font = `${weight} ${size}px Geist, system-ui, sans-serif`; c.letterSpacing = `${-size * .03}px`; };
const draw = () => {
  c.globalAlpha = 1;
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  NAMES.forEach((n) => {
    const p = parts[n];
    if (p.a < .01) return;
    c.globalAlpha = p.a;
    c.fillStyle = '#555'; type(p.size, 400); c.fillText(n, p.x, p.y - p.size * .45);
    c.lineWidth = 2.5; c.strokeStyle = '#bdbdbd'; box(p.x, p.y, p.w, p.h, p.h * .2); c.stroke();
  });
  let p = parts.title;
  c.globalAlpha = p.a; c.fillStyle = '#000'; type(p.size); c.fillText(step > 1 ? 'What’s your email?' : 'Create your account', p.x, p.y);
  p = parts.go;
  c.globalAlpha = p.a; const ink = Math.round(p.ink); c.fillStyle = `rgb(${ink},${ink},${ink})`; box(p.x, p.y, p.w, p.h, p.h * .22); c.fill();
  c.fillStyle = '#fff'; c.textAlign = 'center'; type(p.size); c.fillText(step > 2 ? 'Continue to payment' : 'Submit', p.x + p.w / 2, p.y + p.h / 2 + p.size * .35); c.textAlign = 'left';
  p = parts.bar;
  if (p.a > .01) for (let i = 0; i < 4; i += 1) { c.globalAlpha = p.a; c.fillStyle = i ? '#e4e4e4' : '#c4592a'; box(p.x + i * (p.w + 14) / 4, p.y, (p.w - 42) / 4, p.h, 7); c.fill(); }
  p = parts.wait;
  if (p.a > .01) {
    const t = calm.matches ? 2.6 : clock % 4.4, k = Math.min(1, t / 1.9), fill = 1 - (1 - k) ** 2, done = Math.min(1, Math.max(0, (t - 1.95) / .28));
    c.textAlign = 'center';
    c.globalAlpha = p.a * (1 - done);
    c.fillStyle = '#e8e8e8'; box(300, 520, 600, 26, 13); c.fill();
    c.fillStyle = '#c4592a'; box(300, 520, Math.max(26, 600 * fill), 26, 13); c.fill();
    c.fillStyle = '#000'; type(56); c.fillText(k < .55 ? 'Saving your details' : 'Almost there', 600, 440);
    c.globalAlpha = p.a * done;
    const r = 92 * (.7 + .3 * done);
    c.fillStyle = '#c4592a'; c.beginPath(); c.arc(600, 410, r, 0, 7); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 17; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(558, 413); c.lineTo(588, 443); c.lineTo(644, 378); c.stroke();
    c.fillStyle = '#000'; type(86); c.fillText('You’re in', 600, 635);
  }
  c.globalAlpha = 1;
};

/* ---------- Scene ---------- */
let renderer;
try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { renderer = null; }

const start = () => {
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  root.prepend(canvas);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(20, 1, 1, 200), rig = new T.Group();
  scene.add(rig);

  // a photo studio: a white ceiling, one long window, a warm card, dark flags for edge contrast
  const studio = new T.Scene();
  studio.background = new T.Color(.42, .42, .43);
  const card = (w, h, x, y, z, v, tint = [1, 1, 1]) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(tint[0] * v, tint[1] * v, tint[2] * v), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  };
  card(9, 5, -5, 8, 7, 9); card(2.2, 12, 10, 2, 5, 8); card(5, 3, 1, -9, 6, 1.6, [1, .8, .66]); card(7, 14, -12, -2, 2, .04); card(8, 3, 6, 9, -1, .03); card(2, 8, 4, 0, 13, .05);
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio, .025).texture;
  const key = new T.DirectionalLight(0xffffff, 1.1);
  key.position.set(-5, 9, 10); scene.add(key);

  const slab = (w, h, r, depth, bevel, seg = 10) => {
    const s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
    const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: 40 });
    g.translate(0, 0, -depth - bevel); // the front face lies at z = 0
    return g;
  };
  const noise = (size, fn) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const x = cv.getContext('2d'), d = x.createImageData(size, size);
    for (let i = 0; i < size * size; i += 1) { const v = fn(i % size, Math.floor(i / size)); d.data.set([v[0], v[1], v[2], 255], i * 4); }
    x.putImageData(d, 0, 0);
    const t = new T.CanvasTexture(cv); t.anisotropy = 8; return t;
  };
  const blast = noise(256, () => { const v = 118 + Math.random() * 40; return [v, v, v]; });
  blast.wrapS = blast.wrapT = T.RepeatWrapping; blast.repeat.set(1.1, 1.1);
  const metal = new T.MeshPhysicalMaterial({ color: 0xaeb0ae, metalness: 1, roughness: .38, bumpMap: blast, bumpScale: .5 });
  const glass = new T.MeshPhysicalMaterial({ color: 0x030303, roughness: .3, specularIntensity: .5 });
  const copper = new T.MeshPhysicalMaterial({ color: 0xc9622f, metalness: 1, roughness: .3 });
  // turned metal: the grain runs round the axis, so highlights fan out from the centre
  const grain = noise(512, (x, y) => { const a = Math.atan2(255.5 - y, x - 255.5) + Math.PI / 2; return [128 + 127 * Math.cos(a), 128 + 127 * Math.sin(a), 255]; });
  const rings = noise(512, (() => { const r = Array.from({ length: 400 }, () => 150 + Math.random() * 60); return (x, y) => { const v = r[Math.floor(Math.hypot(x - 255.5, y - 255.5))]; return [v, v, v]; }; })());
  const turned = new T.MeshPhysicalMaterial({ color: 0xdf7a45, metalness: 1, roughness: .4, roughnessMap: rings, anisotropy: .85, anisotropyMap: grain });

  const screenTex = new T.CanvasTexture(paper);
  screenTex.colorSpace = T.SRGBColorSpace; screenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const knob = new T.Group();
  const lamps = new T.InstancedMesh(new T.CircleGeometry(.04, 20), new T.MeshBasicMaterial({ toneMapped: false }), 100);
  const sockets = new T.InstancedMesh(new T.CircleGeometry(.054, 20), new T.MeshBasicMaterial({ color: 0x1b1b1a }), 100);
  const R = 1.62;
  { // knob
    const teeth = new T.Shape(), n = 180;
    for (let i = 0; i <= n * 4; i += 1) { const a = i / (n * 4) * Math.PI * 2, r = R - (i % 4 < 2 ? 0 : .026); if (i) teeth.lineTo(Math.cos(a) * r, Math.sin(a) * r); else teeth.moveTo(r, 0); }
    const side = new T.Mesh(new T.ExtrudeGeometry(teeth, { depth: .92, bevelEnabled: false }), copper);
    const lip = [[R - .03, .9], [R - .02, .95], [R - .05, 1.01], [R - .12, 1.05], [R - .2, 1.055]].map(([x, y]) => new T.Vector2(x, y));
    const edge = new T.Mesh(new T.LatheGeometry(lip, 160), copper); edge.rotation.x = Math.PI / 2;
    const top = new T.Mesh(new T.CircleGeometry(R - .2, 160), turned); top.position.z = 1.055;
    const mark = new T.Mesh(slab(.11, .52, .054, .02, 0), new T.MeshStandardMaterial({ color: 0x161412, roughness: .6 })); mark.position.set(0, R - .66, 1.063);
    knob.add(side, edge, top, mark);
  }
  const collar = new T.Mesh(new T.RingGeometry(R - .1, R + .09, 128), new T.MeshBasicMaterial({ color: 0x20201f }));
  const soft = (w, h, r, blur, alpha) => { // a shadow that is only ever a blurred shape: cheap and perfectly smooth
    const k = 40, pad = blur * 4.6, cv = document.createElement('canvas');
    cv.width = (w + pad * 2) * k; cv.height = (h + pad * 2) * k;
    const x = cv.getContext('2d'), off = cv.width * 2;
    x.shadowColor = `rgba(20,16,12,${alpha})`; x.shadowBlur = blur * k * 1.7; x.shadowOffsetX = off; x.fillStyle = '#000';
    x.beginPath(); x.roundRect(pad * k - off, pad * k, w * k, h * k, r * k); x.fill();
    const m = new T.Mesh(new T.PlaneGeometry(w + pad * 2, h + pad * 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false, toneMapped: false }));
    m.material.map.colorSpace = T.SRGBColorSpace;
    return m;
  };
  const knobShade = soft(R * 2, R * 2, R, .34, .62), knobShadeWide = soft(R * 2, R * 2, R, .8, .34);
  const at = new T.Object3D(), RL = R + .52;
  for (let i = 0; i < 100; i += 1) { const a = Math.PI / 2 - (i + .5) / 100 * Math.PI * 2; at.position.set(Math.cos(a) * RL, Math.sin(a) * RL, 0); at.updateMatrix(); lamps.setMatrixAt(i, at.matrix); sockets.setMatrixAt(i, at.matrix); lamps.setColorAt(i, new T.Color(.1, .1, .1)); }
  lamps.instanceMatrix.needsUpdate = true;

  let tall = null, body = [], size = [12, 6.1], knobAt = [0, 0];
  const build = () => {
    body.forEach((m) => { rig.remove(m); m.geometry.dispose(); }); body = [];
    size = tall ? [6.3, 11.3] : [12.6, 6.3];
    const [w, h] = size, sw = tall ? 5.5 : 6.6, sh = 5.5;
    const sx = tall ? 0 : -w / 2 + .4 + sw / 2, sy = tall ? h / 2 - .4 - sh / 2 : 0;
    knobAt = tall ? [0, -h / 2 + 2.62] : [w / 2 - 2.72, 0];
    const add = (m, x, y, z) => { m.position.set(x, y, z); rig.add(m); body.push(m); return m; };
    const s1 = add(soft(w, h, .9, .4, .5), .1, -.4, -1.02), s2 = add(soft(w, h, .9, 1.05, .3), .2, -1, -1.05);
    s1.renderOrder = -2; s2.renderOrder = -3;
    add(new T.Mesh(slab(w - .16, h - .16, .82, .72, .08, 12), metal), 0, 0, 0);
    add(new T.Mesh(slab(sw, sh, .52, .01, .02, 4), glass), sx, sy, .022);
    const pw = sw - .3, ph = sh - .3, plate = slab(pw, ph, .4, 0, 0), pos = plate.attributes.position, uv = plate.attributes.uv;
    const s = Math.min(pw / W, ph / H) * (tall ? 1.13 : 1);
    for (let i = 0; i < pos.count; i += 1) uv.setXY(i, pos.getX(i) / (s * W) + .5, pos.getY(i) / (s * H) + .5);
    add(new T.Mesh(plate, new T.MeshBasicMaterial({ map: screenTex, toneMapped: false })), sx, sy, .03);
    knob.position.set(knobAt[0], knobAt[1], .02); collar.position.set(knobAt[0], knobAt[1], .012);
    [lamps, sockets].forEach((m, i) => m.position.set(knobAt[0], knobAt[1], i ? .008 : .014));
    knobShade.position.set(knobAt[0] + .14, knobAt[1] - .34, .006); knobShadeWide.position.set(knobAt[0] + .3, knobAt[1] - .75, .004);
  };
  rig.add(knob, collar, lamps, sockets, knobShade, knobShadeWide);

  /* ---------- Fit, project the knob for the real control ---------- */
  const v = new T.Vector3();
  const TILT = [-.27, 0];
  const resize = () => {
    const w = root.clientWidth, h = root.clientHeight, over = Math.round(h * .16), full = h + over * 2, side = Math.round(Math.min(160, w * .12)), wide = w + side * 2;
    const t = w / h < 1;
    if (t !== tall) { tall = t; build(); }
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    renderer.setSize(wide, full, false); Object.assign(canvas.style, { top: `${-over}px`, left: `${-side}px`, width: `${wide}px`, height: `${full}px` });
    camera.aspect = w / h; camera.setViewOffset(w, h, -side, -over, wide, full);
    const need = Math.max((size[1] + (tall ? 1.2 : .75)) / 2, (size[0] + (tall ? .5 : .5)) / 2 / camera.aspect) / Math.tan(camera.fov * Math.PI / 360);
    camera.position.set(0, tall ? -.35 : -.3, need + (tall ? .4 : 0)); camera.updateProjectionMatrix();
    rig.rotation.set(TILT[0], TILT[1], 0); rig.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    const p = v.set(knobAt[0], knobAt[1], 1).applyMatrix4(rig.matrixWorld).project(camera).clone(), q = v.set(knobAt[0] + R + .55, knobAt[1], 1).applyMatrix4(rig.matrixWorld).project(camera);
    const r = (q.x - p.x) / 2 * wide;
    Object.assign(slider.style, { left: `${(p.x + 1) / 2 * wide - side - r}px`, top: `${(1 - p.y) / 2 * full - over - r}px`, width: `${r * 2}px`, height: `${r * 2}px` });
    renderer.render(scene, camera); // resizing clears the canvas, so repaint in the same frame
    wake();
  };

  /* ---------- Motion: one loop that sleeps when everything has arrived ---------- */
  const ANGLE = (s) => (120 - s * 60) * Math.PI / 180;
  let angle = ANGLE(0), speed = 0, held = null, lit = 0, lean = [0, 0], leanTo = [0, 0], raf = 0, last = 0, seen = true;
  const on = new T.Color(4, 1.25, .28).convertSRGBToLinear ? new T.Color(1, .36, .06) : new T.Color(1, .4, .1), off = new T.Color(.085, .08, .075), mix = new T.Color();
  const tick = (now) => {
    raf = 0;
    const dt = Math.min(.034, (now - last) / 1000 || .016); last = now; clock += dt;
    let busy = false;
    const target = held === null ? ANGLE(step) : held;
    if (calm.matches) { angle = target; speed = 0; } else { speed += ((target - angle) * 420 - speed * 30) * dt; angle += speed * dt; if (Math.abs(target - angle) + Math.abs(speed) > .002) busy = true; }
    knob.rotation.z = angle;
    const want = STEPS[step].kept; lit += calm.matches ? want - lit : (want - lit) * Math.min(1, dt * 7);
    if (Math.abs(want - lit) > .05) busy = true; else lit = want;
    for (let i = 0; i < 100; i += 1) lamps.setColorAt(i, mix.copy(off).lerp(on, Math.min(1, Math.max(0, lit - i))));
    lamps.instanceColor.needsUpdate = true;
    let moved = false;
    KEYS.forEach((k) => {
      const p = parts[k], g = goal[k] || { a: 0 };
      Object.keys(g).forEach((m) => { const d = g[m] - p[m]; if (Math.abs(d) > (m === 'a' ? .004 : .15)) { p[m] += calm.matches ? d : d * Math.min(1, dt * (m === 'a' ? 14 : 11)); moved = true; } else p[m] = g[m]; });
    });
    if (moved || (step === 4 && !calm.matches) || tick.fresh) { draw(); screenTex.needsUpdate = true; tick.fresh = false; busy = true; }
    for (let i = 0; i < 2; i += 1) { const d = leanTo[i] - lean[i]; lean[i] += d * Math.min(1, dt * 5); if (Math.abs(d) > .0004) busy = true; }
    rig.rotation.set(TILT[0] + lean[1], TILT[1] + lean[0], 0);
    renderer.render(scene, camera);
    if (busy && seen) wake();
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  tick.fresh = true;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(root);
  new ResizeObserver(resize).observe(root);
  resize();
  document.fonts?.load('500 40px Geist').then(() => { tick.fresh = true; wake(); });
  if (matchMedia('(hover: hover)').matches && !calm.matches) hero.addEventListener('pointermove', (e) => { leanTo = [(e.clientX / innerWidth - .5) * .16, (e.clientY / innerHeight - .5) * .1]; wake(); });
  tick(performance.now());
  root.classList.add('is-live');

  // one small turn and back says "this moves" better than an arrow
  if (!calm.matches) setTimeout(() => { if (step || held !== null) return; held = ANGLE(.38); wake(); setTimeout(() => { if (!step) held = null; wake(); }, 230); }, 1300);
  return { wake, hold: (a) => { held = a; wake(); }, angle: () => angle, ANGLE };
};

/* ---------- Control: works with or without the 3D ---------- */
const lineEl = hero.querySelector('[data-line]'), noteEl = hero.querySelector('[data-note]');
const view = renderer ? start() : null;
const go = (to) => {
  to = Math.min(4, Math.max(0, to));
  if (to === step) return;
  step = to; goal = place(step); clock = 0;
  navigator.vibrate?.(9);
  lineEl.textContent = STEPS[step].line;
  noteEl.textContent = STEPS[step].note;
  hero.classList.toggle('is-fixed', step === 4);
  slider.setAttribute('aria-valuenow', step + 1);
  slider.setAttribute('aria-valuetext', `${STEPS[step].line} ${STEPS[step].kept} of 100 people finish.`);
  view?.wake();
};
slider.addEventListener('keydown', (e) => {
  const to = { ArrowRight: step + 1, ArrowUp: step + 1, ArrowLeft: step - 1, ArrowDown: step - 1, Home: 0, End: 4 }[e.key];
  if (to === undefined) return;
  e.preventDefault(); go(to);
});
slider.addEventListener('pointerdown', (e) => {
  if (e.button) return;
  e.preventDefault(); slider.focus({ preventScroll: true }); slider.setPointerCapture(e.pointerId);
  const r = slider.getBoundingClientRect(), read = (ev) => Math.atan2(-(ev.clientY - r.top - r.height / 2), ev.clientX - r.left - r.width / 2);
  const A = (s) => (120 - s * 60) * Math.PI / 180;
  let was = read(e), turn = A(step), far = 0;
  const move = (ev) => {
    const now = read(ev); let d = now - was; was = now;
    if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
    far += Math.abs(d); turn = Math.min(A(-.22), Math.max(A(4.22), turn + d));
    const pos = (120 - turn * 180 / Math.PI) / 60, near = Math.round(Math.min(4, Math.max(0, pos)));
    go(near);
    const off = pos - near; view?.hold(A(near + Math.sign(off) * Math.abs(off * 2) ** 1.8 / 2)); // the knob sticks in each notch, then gives
  };
  const end = () => {
    slider.removeEventListener('pointermove', move); slider.classList.remove('is-held');
    view?.hold(null);
    if (far < .06) go(step === 4 ? 0 : step + 1); // a plain click moves one notch on
  };
  slider.classList.add('is-held');
  slider.addEventListener('pointermove', move);
  slider.addEventListener('pointerup', end, { once: true });
  slider.addEventListener('pointercancel', end, { once: true });
});
if (!view) root.classList.add('no-gl');
