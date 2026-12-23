// The eye: a lens that looks at the pointer and opens its iris as the pointer comes close.
import * as T from 'three';
import { light, canvas as paint } from './studio.js';

const root = document.querySelector('[data-lens]');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let renderer;
try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch { renderer = null; }
if (renderer) {
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  root.prepend(renderer.domElement);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(22, 1, 1, 100), eye = new T.Group();
  scene.add(eye);
  light(renderer, scene);
  const lamp = new T.DirectionalLight(0xffffff, 1.6); lamp.position.set(-5, 8, 9); scene.add(lamp);
  const V = (list) => list.map(([x, y]) => new T.Vector2(x, y));
  const turn = (list, mat, seg = 160) => { const m = new T.Mesh(new T.LatheGeometry(V(list), seg), mat); m.rotation.x = Math.PI / 2; eye.add(m); return m; };
  const black = new T.MeshPhysicalMaterial({ color: 0x1a1a1b, metalness: .85, roughness: .42, side: T.DoubleSide });
  const inner = new T.MeshPhysicalMaterial({ color: 0x0b0b0c, metalness: .5, roughness: .5, side: T.DoubleSide });
  const copper = new T.MeshPhysicalMaterial({ color: 0xc9622f, metalness: 1, roughness: .26, side: T.DoubleSide });
  turn([[2.72, .1], [2.8, .16], [2.93, .16], [3, .09], [3, -.5]], black);
  turn([[3, -.5], [3.05, -.52], [3.05, -.68], [3, -.7]], copper);
  { // a ribbed focus ring
    const s = new T.Shape(), n = 110;
    for (let i = 0; i <= n * 4; i += 1) { const a = i / (n * 4) * Math.PI * 2, r = i % 4 < 2 ? 3.17 : 3.06; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(r, 0); }
    const g = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: true, bevelSize: .03, bevelThickness: .04, bevelSegments: 2 }), black); g.position.z = -1.86; eye.add(g);
  }
  turn([[3, -1.9], [3, -2.9]], black);
  // the stepped tunnel, with the engraved ring
  turn([[2.72, .1], [2.66, -.12]], inner); turn([[2.12, -.16], [2.1, -.42], [1.98, -.44], [1.96, -.72], [1.84, -.74], [1.82, -1.02], [1.5, -1.05]], inner);
  const words = paint(2048, (c, z) => {
    c.fillStyle = '#121213'; c.fillRect(0, 0, z, z); c.fillStyle = '#d9d9d6'; c.font = '500 74px Geist, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const arc = (t, mid) => { const R = z / 2 * .885, wide = [...t].map((ch) => (c.measureText(ch).width + 5) / R); let a = mid - wide.reduce((x, y) => x + y, 0) / 2; [...t].forEach((ch, i) => { a += wide[i] / 2; c.save(); c.translate(z / 2, z / 2); c.rotate(a); c.fillText(ch, 0, -R); c.restore(); a += wide[i] / 2; }); };
    arc('Pavel Rysych', 0); arc('24-70 mm', 2.15); arc('since 2017', -2.15);
  });
  const ring = new T.Mesh(new T.RingGeometry(2.1, 2.68, 160), new T.MeshPhysicalMaterial({ map: words, metalness: .3, roughness: .5 })); ring.position.z = -.14; eye.add(ring);
  const depth = paint(256, (c, z) => { const g = c.createRadialGradient(z * .44, z * .4, 4, z / 2, z / 2, z / 2); g.addColorStop(0, '#26364a'); g.addColorStop(.45, '#0d1420'); g.addColorStop(1, '#020203'); c.fillStyle = g; c.fillRect(0, 0, z, z); });
  const back = new T.Mesh(new T.CircleGeometry(1.7, 64), new T.MeshBasicMaterial({ map: depth })); back.position.z = -1.9; eye.add(back);
  const blades = [], N = 9, blade = new T.MeshPhysicalMaterial({ color: 0x3a3a3f, metalness: .9, roughness: .3 });
  for (let i = 0; i < N; i += 1) {
    const holder = new T.Group(), b = new T.Mesh(new T.PlaneGeometry(1.9, 1.6), blade);
    b.rotation.y = .16; b.rotation.x = .1; holder.rotation.z = i / N * Math.PI * 2; holder.position.z = -1.45 - i * .02; holder.add(b); eye.add(holder); blades.push(b);
  }
  const dome = (r, sag, z, thick, flip) => {
    const R = (r * r + sag * sag) / (2 * sag), g = new T.SphereGeometry(R, 96, 48, 0, Math.PI * 2, 0, Math.asin(r / R));
    g.rotateX(Math.PI / 2); g.translate(0, 0, -R);
    const m = new T.Mesh(g, new T.MeshPhysicalMaterial({ color: 0, roughness: .02, metalness: 0, ior: 2, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessMinimum: thick, iridescenceThicknessMaximum: thick, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    m.position.z = z; if (flip) { m.rotation.x = Math.PI; } eye.add(m); return m;
  };
  dome(2.1, .5, .16, 390); dome(1.75, .6, -.95, 520, true);
  const shade = new T.Mesh(new T.PlaneGeometry(9.6, 9.6), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: paint(512, (c, z) => { const g = c.createRadialGradient(z / 2, z / 2, z * .2, z / 2, z / 2, z / 2); g.addColorStop(0, 'rgba(20,16,12,.62)'); g.addColorStop(.35, 'rgba(20,16,12,.24)'); g.addColorStop(.7, 'rgba(20,16,12,.05)'); g.addColorStop(1, 'rgba(20,16,12,0)'); c.fillStyle = g; c.fillRect(0, 0, z, z); }) }));
  shade.position.set(.1, -.22, -3); scene.add(shade);

  let raf = 0, last = 0, seen = false, iris = .5, irisTo = .5, look = [-.3, .16], to = [-.3, .16];
  const tick = (now) => {
    raf = 0;
    const dt = Math.min(.034, (now - last) / 1000 || .016); last = now;
    const k = calm.matches ? 1 : Math.min(1, dt * 7);
    look = look.map((v, i) => v + (to[i] - v) * k); iris += (irisTo - iris) * k;
    eye.rotation.set(look[1], look[0], 0);
    shade.position.x = .1 + look[0] * .3; 
    blades.forEach((b) => { b.position.y = iris + .8; b.position.x = .28; });
    renderer.render(scene, camera);
    if (seen && Math.abs(to[0] - look[0]) + Math.abs(to[1] - look[1]) + Math.abs(irisTo - iris) > .001) wake();
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const size = () => {
    const w = root.clientWidth, h = root.clientHeight; renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.position.z = 4.5 / Math.tan(camera.fov * Math.PI / 360) / Math.min(1, camera.aspect); camera.updateProjectionMatrix(); renderer.render(scene, camera); wake();
  };
  new ResizeObserver(size).observe(root);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(root);
  const at = (e) => {
    if (!seen || calm.matches) return;
    const r = root.getBoundingClientRect(), dx = (e.clientX - r.left - r.width / 2) / innerWidth, dy = (e.clientY - r.top - r.height / 2) / innerHeight;
    to = [Math.max(-.62, Math.min(.62, dx * 1.15)), Math.max(-.5, Math.min(.5, dy * .95))];
    irisTo = Math.max(.3, 1.02 - Math.hypot(dx, dy) * 1.7); wake();
  };
  addEventListener('pointermove', at, { passive: true }); addEventListener('pointerdown', at, { passive: true });
  document.fonts?.ready.then(wake);
  size(); tick(performance.now());
}
