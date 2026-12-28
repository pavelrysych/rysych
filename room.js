/* The room: products stand as lit screens on a polished black floor; scrolling moves the camera.
   One fragment shader traces the screens, their reflections and the light they throw. No libraries.
   Without WebGL2 or with reduced motion the page stays a plain list of stills. */
(() => {
  const room = document.querySelector('[data-room]');
  if (!room) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  if (still.matches) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'room__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return;

  const shots = [...room.querySelectorAll('[data-film]')];
  const N = shots.length;
  const solo = room.dataset.room === 'solo';
  const steps = [...room.querySelectorAll('[data-step]')];

  const VS = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `#version 300 es
precision highp float;precision highp int;
#define N ${N}
uniform vec2 R;uniform vec3 O,F,X;uniform vec2 L;uniform float T,E;
uniform vec4 P[N];uniform sampler2D S[N];uniform float A[N];
out vec4 o;
const vec2 H=vec2(.8,.5);
vec3 lin(vec3 c){return c*c*(c*.305306+.682171)+c*.012522878;}
vec3 lod(int i,vec2 u,float l){vec3 c;
${[...Array(N)].map((_, i) => `${i ? 'else ' : ''}if(i==${i})c=textureLod(S[${i}],u,l).rgb;`).join('')}
return lin(c);}
vec3 grad(int i,vec2 u,vec2 x,vec2 y){vec3 c;
${[...Array(N)].map((_, i) => `${i ? 'else ' : ''}if(i==${i})c=textureGrad(S[${i}],u,x,y).rgb;`).join('')}
return lin(c);}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float box(vec2 q,float r){vec2 d=abs(q)-H+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
vec3 ray(vec2 f){vec2 n=(f/R*2.-1.)-L;return normalize(F+X*n.x*T*R.x/R.y+vec3(0,1,0)*n.y*T);}
vec2 hit(int i,vec3 p,vec3 d,out float t){vec3 n=vec3(P[i].w,0.,sqrt(1.-P[i].w*P[i].w));t=dot(P[i].xyz-p,n)/dot(d,n);vec3 q=p+d*t-P[i].xyz;return vec2(q.x*n.z-q.z*n.x,q.y);}
void main(){
 vec3 d=ray(gl_FragCoord.xy),dx=ray(gl_FragCoord.xy+vec2(1,0)),dy=ray(gl_FragCoord.xy+vec2(0,1));
 float n0=h1(gl_FragCoord.xy+fract(E)*61.);
 vec3 c=vec3(0.);float px=length(dx-d);
 float tf=d.y<-1e-4?-O.y/d.y:1e6;
 // floor
 if(tf<60.){
  vec3 p=O+d*tf;float cs=-d.y;
  float w=px*tf/max(cs,.02);
  float g=vn(p.xz*vec2(1.3,1.7))*.6+vn(p.xz*7.)*.28+vn(p.xz*31.)*.12;
  vec2 j=abs(fract(p.xz/1.6+vec2(.5,.5))-.5)*1.6;
  float jw=.0022,line=max(1.-smoothstep(jw,jw+px*tf*1.5,j.x),(1.-smoothstep(jw,jw+w*1.5,j.y)))*clamp(jw*2.2/max(px*tf,1e-5),0.,1.);
  float ro=mix(.035,.115,g);
  float fr=mix(.17,.92,pow(1.-cs,3.2))*mix(1.,.5,g*g)*(1.-.8*line);
  vec3 rd=vec3(d.x,-d.y,d.z);rd=normalize(rd+vec3((vn(p.xz*9.)-.5)*.0016,0.,(vn(p.zx*17.)-.5)*.006));
  float best=1e6;vec3 rc=vec3(0.);
  for(int i=0;i<N;i++){float s;vec2 q=hit(i,p,rd,s);
   if(s<.001||s>best||s>14.)continue;
   if(dot(rd,vec3(P[i].w,0.,sqrt(1.-P[i].w*P[i].w)))>0.)continue;
   float b=ro*s;float m=1.-smoothstep(-b*1.1-.002,b*1.6+.003,box(q,.012));if(m<.003)continue;
   vec3 a=vec3(0.);float k=0.;
   for(int z=0;z<9;z++){float v=(float(z)+n0-.5)/8.-.5;float e=exp(-v*v*7.);vec2 u=q+vec2((h1(gl_FragCoord.yx+float(z)*3.1)-.5)*b*.9,v*b*3.4);u=clamp(u/H*.5+.5,.004,.996);a+=lod(i,vec2(u.x,1.-u.y),log2(max(b*620.,1.)))*e;k+=e;}
   rc=mix(rc,a/k*exp(-s*.42)*A[i],m);if(m>.6)best=s;}
  c+=rc*fr;
  for(int i=0;i<N;i++){vec3 n=vec3(P[i].w,0.,sqrt(1.-P[i].w*P[i].w)),v=P[i].xyz-p;float r2=dot(v,v)+.12;float ff=max(dot(-v,n),0.)*v.y/(r2*r2);c+=lod(i,vec2(.5),9.)*ff*A[i]*.075*(.55+.9*g)*(1.-.7*line);}
  c*=exp(-max(tf-7.,0.)*.12);
 }
 // screens, far to near is not needed: they never overlap by more than an edge
 float bt=tf;
 for(int k=0;k<N;k++){int i=N-1-k;float t;vec2 q=hit(i,O,d,t);if(t<.02)continue;
  float s=box(q,.012),aa=px*t*.9;
  vec3 av=lod(i,vec2(.5),9.);
  c+=av*A[i]*(.045*exp(-max(s,0.)*9.)+.012*exp(-max(s,0.)*2.2))*step(0.,s);
  if(t>bt+.02&&s<0.)continue;
  float m=1.-smoothstep(-aa,aa,s);if(m<=0.)continue;
  float t2;vec2 qx=hit(i,O,dx,t2),qy=hit(i,O,dy,t2);vec2 u=q/H*.5+.5;
  vec2 ux=(qx-q)/H*.5,uy=(qy-q)/H*.5;
  vec3 col=grad(i,vec2(u.x,1.-u.y),vec2(ux.x,-ux.y)*.8,vec2(uy.x,-uy.y)*.8);
  float rim=smoothstep(-.004-aa,-.001,s);
  col=mix(col,av*.6+.03,rim*.5);
  c=mix(c,col*mix(.12,1.,A[i]),m);
 }
 c=max(c,0.);c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
 c+=(n0-.5)/255.*1.6;o=vec4(c,1.);
}`;
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('room', gl.getShaderInfoLog(s)); return null; }
    return s;
  };
  const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return;
  const pr = gl.createProgram();
  gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'a');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n);
  const u = { R: U('R'), O: U('O'), F: U('F'), X: U('X'), L: U('L'), T: U('T'), E: U('E'), P: U('P'), S: U('S'), A: U('A') };
  gl.uniform1iv(u.S, shots.map((_, i) => i));
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');

  const phone = () => { const w = W || innerWidth, h = H || innerHeight; return w < 760 || w / h < 0.8; };
  let W = 0, H = 0;
  const sharp = innerWidth > 1000 && devicePixelRatio > 1.2;

  /* ---------- films as textures: a still first, then the light file, then the full one up close ---------- */
  const put = (s, src) => {
    gl.activeTexture(gl.TEXTURE0 + s.i);
    gl.bindTexture(gl.TEXTURE_2D, s.tex);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); } catch { /* frame not ready */ }
  };
  const makeVideo = (url) => {
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.src = url; return v;
  };
  const screens = shots.map((el, i) => {
    const s = { i, base: el.dataset.film, tex: gl.createTexture(), lit: 0, lo: null, hi: null, use: null, last: -1, ready: false };
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, s.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([8, 9, 12, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.generateMipmap(gl.TEXTURE_2D);
    const img = el.querySelector('img');
    const seed = () => { if (!s.use) put(s, img); s.ready = true; };
    if (img.complete && img.naturalWidth) seed(); else { img.loading = 'eager'; img.addEventListener('load', seed, { once: true }); }
    return s;
  });
  let paused = false;
  try { paused = localStorage.getItem('motion') === 'paused'; } catch { /* storage blocked */ }
  const play = (v) => { if (v.paused) v.play().catch(() => {}); };
  const film = (s, wanted, close) => {
    if (!wanted || paused || document.hidden) { s.lo?.pause(); s.hi?.pause(); return; }
    if (!s.lo) s.lo = makeVideo(`${s.base}-m.mp4`);
    const wantHi = close && sharp;
    if (wantHi && !s.hi) { s.hi = makeVideo(`${s.base}.mp4`); }
    if (wantHi && s.use !== s.hi && s.lo.readyState > 1) {
      if (!s.synced && s.hi.readyState > 0) { s.hi.currentTime = Math.min(s.lo.currentTime + 0.25, (s.hi.duration || 1) - 0.1); s.synced = true; }
      if (s.synced && s.hi.readyState > 2 && !s.hi.seeking && s.lo.currentTime >= s.hi.currentTime - 0.03) { play(s.hi); s.use = s.hi; s.lo.pause(); }
    } else if (!wantHi && s.use === s.hi && s.hi) {
      s.lo.currentTime = s.hi.currentTime; s.use = s.lo; s.hi.pause(); s.synced = false;
    }
    if (s.use !== s.hi || !s.hi) { play(s.lo); if (s.lo.readyState > 1) s.use = s.lo; } else play(s.hi);
    const v = s.use;
    if (v && v.readyState > 1 && !v.seeking && v.currentTime !== s.last) { s.last = v.currentTime; put(s, v); }
  };

  /* ---------- where things stand, and where the camera stands ---------- */
  let scale = Math.min(devicePixelRatio || 1, 2), P, poses;
  const floor = Math.max(0.8, Math.min(1.3, devicePixelRatio || 1));
  const TAN = Math.tan((32 * Math.PI) / 360);
  const front = (i, share, cx, cy, wide) => {
    // straight on: the screen keeps true right angles, the lens shifts instead of tilting
    const [x, y, z, sn] = P[i], cn = Math.sqrt(1 - sn * sn), asp = W / H;
    const h = Math.min(share, (wide * asp) / 1.6), dist = 1 / (2 * TAN * h);
    const eye = 0.62;
    return { o: [x + sn * dist, eye, z + cn * dist], yaw: Math.atan2(-sn, -cn), l: [cx, cy - (y - eye) / (dist * TAN)] };
  };
  const layout = () => {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    const m = phone(), asp = W / H;
    if (solo) P = [[0, 0.56, 0, 0]];
    else P = shots.map((_, i) => (m ? [0, 0.56, -i * 1.5, 0] : [i * 1.9, 0.56, -i * 2, -0.12]));
    if (solo) {
      // a phone opens a case straight on: nothing cut off, no empty scroll below
      const a = m ? front(0, 0.6, 0, 0.36, 0.94) : front(0, 0.64, 0, 0.2, 0.8);
      const wide = m ? { o: [-1.1, 0.8, 4.6], yaw: Math.atan2(0.21, -1), l: [0.04, 0.3] } : { o: [-1.5, 0.66, 3.05], yaw: Math.atan2(0.4, -1), l: [0.16, 0.2] };
      poses = m ? [a, a] : [wide, a];
    } else {
      const intro = m ? { o: [0, 1.9, 7.9 / Math.min(1.5, asp / 0.46)], yaw: Math.PI, l: [0, 1.02] }
        : { o: [-0.95, 0.72, 4.35 * Math.max(1, 1.6 / asp)], yaw: Math.atan2(0.37, -1), l: [-0.02, 0.3] };
      poses = [intro, ...shots.map((_, i) => (m ? front(i, 0.5, 0, 0.42, 0.92) : front(i, 0.57, 0, 0.27, 0.72)))];
    }
    const w = Math.round(W * scale), h = Math.round(H * scale);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform4fv(u.P, P.flat());
  };

  const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
  const mix = (a, b, k) => a + (b - a) * k;
  let at = -1, mx = 0, my = 0, tx = 0, ty = 0, seen = true, slow = 0, count = 0, prev = 0, dirty = 3;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; mouse = { target: e.target, x: e.clientX, y: e.clientY }; } }, { passive: true });

  // Which screen is under this point of the page: the same ray the shader casts, against every screen. -1 for none.
  let cam = null, over = -1, mouse = null;
  const pick = (cx, cy) => {
    if (!cam || solo) return -1;
    const box = canvas.getBoundingClientRect(), nx = ((cx - box.left) / box.width) * 2 - 1 - cam.l[0], ny = 1 - ((cy - box.top) / box.height) * 2 - cam.l[1];
    const { o, f, X } = cam, h = nx * TAN * (box.width / box.height), d = [f[0] + X[0] * h, ny * TAN, f[2] + X[2] * h];
    let best = 1e6, found = -1;
    P.forEach((q, n) => {
      const sn = q[3], cn = Math.sqrt(1 - sn * sn), x = phone() ? q[0] - ease((cam.near - n - 1) / 0.8) * 2.6 : q[0];
      const t = ((x - o[0]) * sn + (q[2] - o[2]) * cn) / (d[0] * sn + d[2] * cn);
      if (t <= 0.05 || t >= best) return;
      const px = o[0] + d[0] * t - x, py = o[1] + d[1] * t - q[1], pz = o[2] + d[2] * t - q[2];
      if (Math.abs(px * cn - pz * sn) < 0.8 && Math.abs(py) < 0.5) { best = t; found = n; }
    });
    return found;
  };
  // a neighbour under the pointer lights up: a click takes the camera there
  const aim = (e) => { const on = e.target.closest?.('.hit') ? pick(e.x, e.y) : -1; over = on >= 0 && on + 1 !== Math.round(cam.near) ? on : -1; };
  const progress = () => {
    // each step owns one stretch of scroll; the camera rests for the first and last part of it
    if (solo && phone()) return 0;
    const top = room.getBoundingClientRect().top, n = poses.length - 1;
    const total = room.offsetHeight - (H || innerHeight);
    return Math.min(n, Math.max(0, (-top / Math.max(1, total)) * n));
  };
  const frame = (now) => {
    requestAnimationFrame(frame);
    if (!seen || document.hidden) return;
    // browsers can open a tab at one size and settle at another without saying so: trust the canvas itself
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch) return;
    if (Math.abs(cw - W) > 0.5 || Math.abs(ch - H) > 0.5) layout();
    const goal = progress();
    if (at < 0) at = goal;
    const dt = Math.min(64, now - prev); prev = now;
    at += (goal - at) * (1 - Math.exp(-dt / 95));
    if (Math.abs(goal - at) < 0.0004) at = goal;
    mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
    const i = Math.min(poses.length - 2, Math.floor(at)), k = ease((at - i - 0.14) / 0.72);
    const a = poses[i], b = poses[i + 1], arc = solo ? 0 : Math.sin(Math.PI * k);
    const yaw = mix(a.yaw > 0 ? a.yaw - 2 * Math.PI : a.yaw, b.yaw > 0 ? b.yaw - 2 * Math.PI : b.yaw, k) + mx * 0.03;
    const back = i === 0 ? 0 : arc * 0.75;
    const f = [Math.sin(yaw), 0, Math.cos(yaw)];
    const X = [-f[2], 0, f[0]];
    const o = [0, 1, 2].map((q) => mix(a.o[q], b.o[q], k));
    o[0] += -f[0] * back + X[0] * mx * 0.16; o[2] += -f[2] * back + X[2] * mx * 0.16; o[1] += arc * (i === 0 ? 0 : 0.1) - my * 0.06;
    const near = i + k;
    // on a phone the screens stand in one queue: the one you have seen slides aside
    if (!solo && phone()) gl.uniform4fv(u.P, P.flatMap((q, n) => [q[0] - ease((near - n - 1) / 0.8) * 2.6, q[1], q[2], q[3]]));
    screens.forEach((s) => {
      const idx = solo ? 0 : s.i + 1, away = Math.abs(near - idx), all = near < 0.6 && !phone();
      film(s, solo || away < 0.75 || (near < 0.6 && s.i === 0) || (all && (count + s.i) % 2 === 0) || (all && !s.use), solo ? true : away < 0.3);
      const on = solo ? 1 : near < 1 ? mix(1, s.i === 0 ? 1 : 0.32, k) : Math.max(s.i === over ? 0.85 : 0.32, 1 - away * 0.68);
      s.lit += ((s.ready ? on : 0) - s.lit) * (1 - Math.exp(-dt / 260));
    });
    if (count++ % 1 === 0) {
      gl.uniform2f(u.R, canvas.width, canvas.height);
      gl.uniform3fv(u.O, o); gl.uniform3fv(u.F, f); gl.uniform3fv(u.X, X);
      gl.uniform2f(u.L, mix(a.l[0], b.l[0], k), mix(a.l[1], b.l[1], k));
      gl.uniform1f(u.T, TAN); gl.uniform1f(u.E, (now % 1000) / 1000); gl.uniform1fv(u.A, screens.map((s) => s.lit));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    steps.forEach((el, q) => {
      const v = Math.max(0, Math.min(1, 1 - (Math.abs(near - q) - 0.06) / 0.2));
      el.style.setProperty('--on', v.toFixed(3));
      el.classList.toggle('is-on', v > 0.5);
    });
    room.style.setProperty('--at', near.toFixed(3));
    cam = { o, f, X, l: [mix(a.l[0], b.l[0], k), mix(a.l[1], b.l[1], k)], near };
    if (mouse) aim(mouse);
    // slower machines get fewer pixels, not fewer frames
    if (count > 30) { slow = mix(slow, dt, 0.06); if (slow > 25 && scale > floor && count % 40 === 0) { scale = Math.max(floor, scale * 0.85); slow = 16; layout(); } }
  };

  room.classList.add('is-live');
  (room.querySelector('[data-stage]') || room).prepend(canvas);
  layout();
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) screens.forEach((s) => film(s, false)); }).observe(room);
  document.addEventListener('visibilitychange', () => { if (document.hidden) screens.forEach((s) => film(s, false)); });
  document.addEventListener('motionchange', (e) => { paused = e.detail.paused; });
  canvas.addEventListener('webglcontextlost', () => { room.classList.remove('is-live'); canvas.remove(); seen = false; });
  const goTo = (q, smooth) => {
    const total = room.offsetHeight - (H || innerHeight);
    scrollTo({ top: room.offsetTop + (total * q) / (poses.length - 1), behavior: smooth ? 'smooth' : 'instant' });
  };
  room.addEventListener('click', (e) => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !e.target.closest('.hit')) return;
    const n = pick(e.clientX, e.clientY);
    if (n < 0 || n + 1 === Math.round(cam.near)) return; // the screen in front, or none: its own link
    e.preventDefault(); e.stopPropagation(); goTo(n + 1, true);
  }, true);
  steps.forEach((el, q) => el.addEventListener('focusin', (e) => { if (!el.classList.contains('is-on') && e.target.matches(':focus-visible')) goTo(q, false); }));
  document.querySelectorAll('[data-goto]').forEach((el) => el.addEventListener('click', (e) => { e.preventDefault(); goTo(+el.dataset.goto, true); }));
  if (location.hash === '#work' && !solo) requestAnimationFrame(() => goTo(1, false));
  requestAnimationFrame((t) => { prev = t; frame(t); });
})();
