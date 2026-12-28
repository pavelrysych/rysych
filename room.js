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
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !held?.on) { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; mouse = { target: e.target, x: e.clientX, y: e.clientY }; } }, { passive: true });

  // Which screen is under this point of the page: the same ray the shader casts, against every screen. -1 for none.
  let cam = null, over = -1, mouse = null, touch = null;
  const pick = (cx, cy) => {
    touch = null;
    if (!cam || solo) return -1;
    const box = canvas.getBoundingClientRect(), nx = ((cx - box.left) / box.width) * 2 - 1 - cam.l[0], ny = 1 - ((cy - box.top) / box.height) * 2 - cam.l[1];
    const { o, f, X } = cam, h = nx * TAN * (box.width / box.height), d = [f[0] + X[0] * h, ny * TAN, f[2] + X[2] * h];
    let best = 1e6, found = -1;
    P.forEach((q, n) => {
      const sn = q[3], cn = Math.sqrt(1 - sn * sn), x = phone() ? q[0] - ease((cam.near - n - 1) / 0.8) * 2.6 : q[0];
      const t = ((x - o[0]) * sn + (q[2] - o[2]) * cn) / (d[0] * sn + d[2] * cn);
      if (t <= 0.05 || t >= best) return;
      const px = o[0] + d[0] * t - x, py = o[1] + d[1] * t - q[1], pz = o[2] + d[2] * t - q[2];
      if (Math.abs(px * cn - pz * sn) < 0.8 && Math.abs(py) < 0.5) { best = t; found = n; touch = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t]; }
    });
    return found;
  };
  // a neighbour under the pointer lights up: a click takes the camera there
  const aim = (e) => { const on = e.target.closest?.('.hit') ? pick(e.x, e.y) : -1; over = on >= 0 && on + 1 !== Math.round(cam.near) ? on : -1; room.classList.toggle('can-drag', on >= 0 && !phone()); };

  /* ---------- the row can be pulled with the mouse ---------- */
  // On the first screen the whole row slides past (row: how many screens have gone by). Closer up the pull moves the scroll.
  const STEP = [1.9, 0, -2], last = N - 1;
  let row = 0, rowTo = 0, rowV = 0, held = null, free = null, shift = 0, jump = null, eye = null;
  const turn = (y) => (y > 0 ? y - 2 * Math.PI : y);
  const pose = (near) => {
    const i = Math.min(poses.length - 2, Math.max(0, Math.floor(near))), k = near - i, a = poses[i], b = poses[i + 1];
    const arc = solo ? 0 : Math.sin(Math.PI * k), yaw = mix(turn(a.yaw), turn(b.yaw), k), back = i === 0 ? 0 : arc * 0.75;
    const o = [0, 1, 2].map((q) => mix(a.o[q], b.o[q], k));
    o[0] -= Math.sin(yaw) * back; o[2] -= Math.cos(yaw) * back; o[1] += arc * (i === 0 ? 0 : 0.1);
    if (i === 0 && row) { o[0] += STEP[0] * row * (1 - k); o[2] += STEP[2] * row * (1 - k); }
    return { o, yaw, l: [mix(a.l[0], b.l[0], k), mix(a.l[1], b.l[1], k)], near };
  };
  const nearOf = (v) => { const i = Math.min(poses.length - 2, Math.floor(v)); return i + ease((v - i - 0.14) / 0.72); };
  const atOf = (near) => { // the other way round: which scroll shows this place
    const i = Math.min(poses.length - 2, Math.floor(near)); let a = 0, b = 1;
    for (let n = 0; n < 30; n++) { const m = (a + b) / 2; if (ease(m) < near - i) a = m; else b = m; }
    return near - i < 1e-4 ? i : near - i > 1 - 1e-4 ? i + 1 : i + 0.14 + 0.72 * a;
  };
  const wide = () => TAN * (W / H);
  const across = (c, w) => { const f = [Math.sin(c.yaw), Math.cos(c.yaw)], v = [w[0] - c.o[0], w[2] - c.o[2]]; return (-v[0] * f[1] + v[1] * f[0]) / ((v[0] * f[0] + v[1] * f[1]) * wide()) + c.l[0]; };
  const soft = (x, a, b) => (x < a ? a - 0.3 * (1 - Math.exp((x - a) / 0.3)) : x > b ? b + 0.3 * (1 - Math.exp((b - x) / 0.3)) : x);
  const pull = (x) => { // the point that was taken stays under the pointer
    const nx = ((x - held.box.left) / held.box.width) * 2 - 1;
    if (held.intro) {
      const f = [Math.sin(held.yaw), Math.cos(held.yaw)], v = [held.w[0] - held.o[0], held.w[2] - held.o[2]], K = wide();
      const lat = -v[0] * f[1] + v[1] * f[0], deep = v[0] * f[0] + v[1] * f[1], dl = -STEP[0] * f[1] + STEP[2] * f[0], dd = STEP[0] * f[0] + STEP[2] * f[1];
      const n = Math.min(nx - held.l, (dl - 0.14) / (K * dd));
      return soft((lat - n * K * deep) / (dl - n * K * dd), 0, last);
    }
    let a = Math.max(1, held.from - 1.6), b = Math.min(N, held.from + 1.6);
    const gap = nx - held.miss, left = across(pose(a), held.w), right = across(pose(b), held.w);
    shift = gap > left && a === 1 ? -0.5 * (1 - Math.exp((left - gap) * 1.4)) : gap < right && b === N ? 0.5 * (1 - Math.exp((gap - right) * 1.4)) : 0;
    for (let n = 0; n < 26; n++) { const m = (a + b) / 2; if (across(pose(m), held.w) > gap) a = m; else b = m; }
    return (a + b) / 2;
  };
  const top = (v) => room.offsetTop + ((room.offsetHeight - (H || innerHeight)) * v) / (poses.length - 1);
  const fly = (q) => { // straight to a screen, not past all the others
    jump = { from: eye, text: Math.round(cam.near), t: 0 };
    if (q === null) at = progress(); else { scrollTo({ top: top(q), behavior: 'instant' }); at = q; }
    row = rowTo = rowV = shift = 0; free = null;
  };
  const release = () => {
    const h = held; held = null; room.classList.remove('is-dragging');
    if (!h?.on) return;
    const was = h.intro ? h.row : h.from, is = h.intro ? row : h.v, thrown = is + Math.max(-1.4, Math.min(1.4, h.speed * 0.2));
    let q = Math.round(thrown); if (q === Math.round(was) && Math.abs(is - was) > 0.16) q += Math.sign(is - was);
    const s = Math.max(-7, Math.min(7, h.speed));
    if (h.intro) { rowTo = Math.max(0, Math.min(last, q)); rowV = s; } else free = { v: is, to: Math.max(1, Math.min(N, q)), s };
    const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
    addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, { capture: true }), 60);
  };
  room.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button || !cam || solo || phone() || jump || !e.target.closest('.hit')) return;
    const n = pick(e.clientX, e.clientY), w = touch; if (n < 0 || (cam.near > 0.03 && cam.near < 0.97)) return;
    const box = canvas.getBoundingClientRect(), intro = cam.near <= 0.03, now = free ? free.v : cam.near;
    held = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, box, w, intro, row, from: now, v: now, speed: 0, t: performance.now(), yaw: cam.yaw, l: cam.l[0], o: [cam.o[0] - STEP[0] * row, 0, cam.o[2] - STEP[2] * row], miss: 0 };
    if (!intro) held.miss = ((e.clientX - box.left) / box.width) * 2 - 1 - across(pose(now), w); // what the tilt after the mouse adds
    rowTo = row; rowV = 0; free = null;
  });
  addEventListener('pointermove', (e) => {
    if (!held || e.pointerId !== held.id) return;
    if (!(e.buttons & 1)) return release();
    if (!held.on) {
      if (Math.abs(e.clientX - held.x) < 6 || Math.abs(e.clientX - held.x) < Math.abs(e.clientY - held.y)) return;
      held.on = true; room.classList.add('is-dragging'); try { room.setPointerCapture(held.id); } catch { /* the pointer is gone */ }
    }
    held.to = pull(e.clientX);
  });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (held && e.pointerId === held.id) release(); });
  room.addEventListener('dragstart', (e) => e.preventDefault());
  addEventListener('wheel', () => { free = null; }, { passive: true });
  const slide = (dt) => { // one frame of the pull, of the throw after it, or of the way back into place
    const s = dt / 1000;
    if (held?.on && held.to !== undefined) {
      const is = held.intro ? row : held.v, next = is + (held.to - is) * (1 - Math.exp(-dt / 28));
      held.speed += ((next - is) / Math.max(s, 0.001) - held.speed) * 0.35;
      if (held.intro) { row = next; rowTo = row; } else { held.v = next; at = atOf(next); scrollTo({ top: top(at), behavior: 'instant' }); }
      return true;
    }
    if (row !== rowTo) { // a spring without a bounce
      for (let n = 0; n < 4; n++) { rowV += (64 * (rowTo - row) - 16 * rowV) * s / 4; row += rowV * s / 4; }
      if (Math.abs(rowTo - row) < 0.0006 && Math.abs(rowV) < 0.01) { row = rowTo; rowV = 0; }
    }
    if (shift && !held?.on) { shift *= Math.exp(-dt / 90); if (Math.abs(shift) < 0.001) shift = 0; }
    if (free) {
      for (let n = 0; n < 4; n++) { free.s += (64 * (free.to - free.v) - 16 * free.s) * s / 4; free.v += free.s * s / 4; }
      const done = Math.abs(free.to - free.v) < 0.0008 && Math.abs(free.s) < 0.01;
      at = done ? free.to : atOf(Math.max(1, Math.min(N, free.v))); scrollTo({ top: top(at), behavior: 'instant' }); if (done) free = null;
      return true;
    }
    return false;
  };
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
    const dt = Math.min(64, now - prev); prev = now;
    const pulled = !solo && slide(dt), goal = progress();
    if (at < 0) at = goal;
    if (!pulled) { at += (goal - at) * (1 - Math.exp(-dt / 95)); if (Math.abs(goal - at) < 0.0004) at = goal; }
    // the page is scrolled on from a row that was pulled: the camera goes to the screen that stands in front
    if (row && !held && !jump && goal > 0.015) fly(goal < 0.9 ? Math.round(rowTo) + 1 : null);
    if (!held?.on) { mx += (tx - mx) * 0.05; my += (ty - my) * 0.05; }
    let c = pose(nearOf(at)), show = null;
    if (jump) {
      jump.t += dt / 1150; const w = ease(jump.t), g = jump.from;
      c = { o: c.o.map((q, n) => mix(g.o[n], q, w)), yaw: mix(g.yaw, c.yaw, w), l: [mix(g.l[0], c.l[0], w), mix(g.l[1], c.l[1], w)], near: c.near };
      if (jump.text !== Math.round(c.near)) show = [jump.text, 1 - ease(w / 0.4), ease((w - 0.5) / 0.5)];
      if (jump.t >= 1) jump = null;
    }
    eye = { o: [...c.o], yaw: c.yaw, l: [...c.l] };
    const near = c.near, k = near < 1 ? near : 1, yaw = c.yaw + mx * 0.03, f = [Math.sin(yaw), 0, Math.cos(yaw)], X = [-f[2], 0, f[0]], o = c.o;
    o[0] += X[0] * (mx * 0.16 + shift); o[2] += X[2] * (mx * 0.16 + shift); o[1] -= my * 0.06;
    // on a phone the screens stand in one queue: the one you have seen slides aside
    if (!solo && phone()) gl.uniform4fv(u.P, P.flatMap((q, n) => [q[0] - ease((near - n - 1) / 0.8) * 2.6, q[1], q[2], q[3]]));
    screens.forEach((s) => {
      const idx = solo ? 0 : s.i + 1, away = Math.abs(near - idx), all = near < 0.6 && !phone();
      film(s, solo || away < 0.75 || (near < 0.6 && s.i === Math.round(row)) || (all && (count + s.i) % 2 === 0) || (all && !s.use), solo ? true : away < 0.3);
      const on = solo ? 1 : near < 1 ? mix(1, s.i === 0 ? 1 : 0.32, k) : Math.max(s.i === over ? 0.85 : 0.32, 1 - away * 0.68);
      s.lit += ((s.ready ? on : 0) - s.lit) * (1 - Math.exp(-dt / 260));
    });
    if (count++ % 1 === 0) {
      gl.uniform2f(u.R, canvas.width, canvas.height);
      gl.uniform3fv(u.O, o); gl.uniform3fv(u.F, f); gl.uniform3fv(u.X, X);
      gl.uniform2f(u.L, c.l[0], c.l[1]);
      gl.uniform1f(u.T, TAN); gl.uniform1f(u.E, (now % 1000) / 1000); gl.uniform1fv(u.A, screens.map((s) => s.lit));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    steps.forEach((el, q) => {
      let v = Math.max(0, Math.min(1, 1 - (Math.abs(near - q) - 0.06) / 0.2));
      if (show) v = q === show[0] ? show[1] : v * show[2]; // on a straight flight one text leaves before the other comes
      el.style.setProperty('--on', v.toFixed(3));
      el.classList.toggle('is-on', v > 0.5);
    });
    room.style.setProperty('--at', near.toFixed(3));
    cam = { o, f, X, l: c.l, near, yaw };
    if (mouse && !held?.on) aim(mouse);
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
    e.preventDefault(); e.stopPropagation(); if (cam.near < 0.5 || Math.abs(n + 1 - cam.near) > 1.5) fly(n + 1); else goTo(n + 1, true);
  }, true);
  steps.forEach((el, q) => el.addEventListener('focusin', (e) => { if (!el.classList.contains('is-on') && e.target.matches(':focus-visible')) goTo(q, false); }));
  document.querySelectorAll('[data-goto]').forEach((el) => el.addEventListener('click', (e) => { e.preventDefault(); if (row) fly(+el.dataset.goto); else goTo(+el.dataset.goto, true); }));
  if (location.hash === '#work' && !solo) requestAnimationFrame(() => goTo(1, false));
  requestAnimationFrame((t) => { prev = t; frame(t); });
})();
