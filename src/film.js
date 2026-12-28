// The CV as one film. The scroll moves the camera from stop to stop; at a stop the picture is a living loop.
// Everything is painted on one canvas, so nothing shows where a loop ends and a flight begins:
// a loop may be left at any moment, and its current frame bends into the first frame of the flight (rest{i}-f.webp says how).
// Units are screens of scroll. Files: assets/story/rest{1..9} are the stops, fly{1..8} the flights between them.
import info from './film.json';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tall = innerWidth / innerHeight < .9;
const set = tall ? 'm' : 'd';
// A large sharp screen that plays AV1 gets the 2560 px files: they weigh no more than the smaller H.264 ones.
const big = !tall && matchMedia('(min-width: 1950px), (min-width: 1200px) and (min-resolution: 1.4dppx)').matches;
const av1 = big && document.createElement('video').canPlayType('video/mp4; codecs="av01.0.12M.08"') === 'probably';
const thin = tall || navigator.connection?.saveData;
const at = '/assets/story/', v = '?v=10';
const STOPS = 9, COUNT = 97;           // stored frames of a flight: a phone uses every one, a wide screen every fourth
const REST = .42, FLY = 1.5;           // length of a stop and of a flight
const SKIP = .22;                      // the first stop is shorter
const BEND = 260, LAND = 340;          // ms in which a loop turns into the flight, and in which a flight settles into the next loop
const WINDOW = tall ? .375 : 1;        // the share of the full picture that this set shows
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const part = (x, a, b) => clamp((x - a) / (b - a));
const soft = (t) => t * t * (3 - 2 * t);
const from = (i) => (i - 1) * (REST + FLY);          // where stop i begins
const LENGTH = from(STOPS) + .4;
const size = (s) => [s.videoWidth || s.naturalWidth || s.width, s.videoHeight || s.naturalHeight || s.height];

/* ---------- The painter: one picture, or one bending into another ---------- */
const VERT = 'attribute vec2 p;varying vec2 q;void main(){q=p*vec2(.5,-.5)+.5;gl_Position=vec4(p,0,1);}';
const FRAG = `precision highp float;varying vec2 q;uniform sampler2D A,B,F;uniform vec2 cover,crop,sa,sb;uniform float w,tile,next,mixT,use;
vec3 fine(sampler2D t,vec2 x,vec2 s){vec2 p=x*s,c=floor(p-.5)+.5,f=p-c,g=f*f,h=g*f,u=-.5*h+g-.5*f,v=1.5*h-2.5*g+1.,m=-1.5*h+2.*g+.5*f,n=.5*h-.5*g,k=v+m,o=(c+m/k)/s,a=(c-1.)/s,b=(c+2.)/s;
vec4 r=vec4(texture2D(t,o).rgb,1.)*k.x*k.y+vec4(texture2D(t,vec2(o.x,a.y)).rgb,1.)*k.x*u.y+vec4(texture2D(t,vec2(a.x,o.y)).rgb,1.)*u.x*k.y+vec4(texture2D(t,vec2(b.x,o.y)).rgb,1.)*n.x*k.y+vec4(texture2D(t,vec2(o.x,b.y)).rgb,1.)*k.x*n.y;return clamp(r.rgb/r.a,0.,1.);}
vec3 look(vec2 x,float n){vec2 c=vec2(mod(n,8.),floor(n/8.)),m=vec2(.5/128.,.5/72.);vec3 v=texture2D(F,(c+clamp(vec2(crop.x+x.x*crop.y,x.y),m,1.-m))/vec2(8.,ROWS)).rgb;return vec3((v.rg*255.-128.)/127.*vec2(.07/crop.y,.07*1.7778),v.b);}
void main(){vec2 x=(q-.5)*cover+.5;if(use<.5){gl_FragColor=vec4(fine(B,x,sb),1.);return;}
vec3 l=use<1.5?vec3(0.):mix(look(x,tile),look(x,next),mixT);vec2 u=l.xy;float z=mix(w,smoothstep(.4,.6,w),l.z);vec3 a=fine(A,clamp(x+u*z,0.,1.),sa),b=fine(B,clamp(x-u*(1.-z),0.,1.),sb);gl_FragColor=vec4(mix(a,b,z),1.);}`; // fine: a picture enlarged with sharp edges instead of soft ones. // l.z: a display, its picture changes at once and leaves no double
const ROWS = 8;                        // rows of tiles in every flow sheet
const painter = (canvas, plain) => {
  const gl = !plain && canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) { // no WebGL: the same thing with a dissolve instead of bending
    const c = canvas.getContext('2d', { alpha: false });
    const put = (s, a) => { const [sw, sh] = size(s), z = Math.max(canvas.width / sw, canvas.height / sh); c.globalAlpha = a; c.drawImage(s, (canvas.width - sw * z) / 2, (canvas.height - sh * z) / 2, sw * z, sh * z); };
    return { fit() { c.imageSmoothingQuality = 'high'; }, draw(b, a, w) { put(b, 1); if (a && w < 1) put(a, 1 - w); }, keep: () => null };
  }
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG.replace('ROWS', `${ROWS}.`))); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(pr, n), U = Object.fromEntries(['cover', 'crop', 'sa', 'sb', 'w', 'tile', 'next', 'mixT', 'use'].map((n) => [n, u(n)]));
  const tex = [0, 1, 2].map((n) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, x] of [['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR']]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], gl[x]); return t; });
  ['A', 'B', 'F'].forEach((n, k) => gl.uniform1i(u(n), k));
  const send = (n, s, raw) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, raw ? gl.NONE : gl.BROWSER_DEFAULT_WEBGL); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); };
  let sheet = null, held = null;
  return {
    fit() { gl.viewport(0, 0, canvas.width, canvas.height); },
    // b: the picture. a, w: the frame it is bending from and how far. flow: sheet and place in it.
    draw(b, a, w, flow) {
      const [sw, h] = size(b), r = (canvas.width / canvas.height) / (sw / h);
      gl.uniform2f(U.cover, r > 1 ? 1 : r, r > 1 ? 1 / r : 1); gl.uniform2f(U.sb, sw, h); send(1, b);
      const bend = a && w < 1; gl.uniform1f(U.use, bend ? flow ? 2 : 1 : 0);
      if (bend) {
        if (held !== a.key) { gl.uniform2f(U.sa, ...size(a.src)); send(0, a.src); held = a.key; }
        const f = flow?.sheet; if (f && sheet !== f) { send(2, f, true); sheet = f; }
        if (f) { const n = clamp(flow.place, 0, flow.count - 1); gl.uniform2f(U.crop, flow.left, WINDOW); gl.uniform1f(U.tile, Math.floor(n)); gl.uniform1f(U.next, Math.min(flow.count - 1, Math.floor(n) + 1)); gl.uniform1f(U.mixT, n % 1); }
        gl.uniform1f(U.w, w);
      } else held = null;
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    bends: true,
  };
};

const root = document.querySelector('[data-film]');
if (root) {
  const stage = root.querySelector('.film__stage');
  let canvas = root.querySelector('canvas'), paint = painter(canvas);
  const guard = () => canvas.addEventListener('webglcontextlost', () => { const c = canvas.cloneNode(); canvas.replaceWith(c); canvas = c; paint = painter(c, true); measure(); }, { once: true }); // the graphics card was taken away: go on without it
  const shade = root.querySelector('.film__shade');
  const beats = [...root.querySelectorAll('.beat')];  // one per stop, in order
  const track = root.querySelector('.film__track'), ticks = [...track.querySelectorAll('a')];
  // The place and the year are typed letter by letter, like the opening titles of a mission.
  root.querySelectorAll('.beat__where').forEach((el) => {
    const text = el.textContent, type = document.createElement('span'), read = document.createElement('span');
    type.className = 'beat__type'; type.setAttribute('aria-hidden', 'true'); read.className = 'visually-hidden'; read.textContent = text;
    [...text].forEach((ch, n) => { const i = document.createElement('i'); i.textContent = ch; i.style.setProperty('--n', n + 6); type.append(i); });
    el.replaceChildren(read, type);
  });
  root.style.height = `${(LENGTH - SKIP + 1) * 100}svh`;
  const top = (x) => root.offsetTop + (x - SKIP) * h; // place in the film -> place on the page
  let h = 0, p = null, speed = 0, running = false, last = 0;

  /* ---------- Pictures ---------- */
  const ready = (i) => i && i.complete && i.naturalWidth > 0;
  const picture = (src) => { const i = new Image(); i.decoding = 'async'; i.onload = wake; i.src = src; return i; };
  const stills = {}, reels = {}, sheets = {};
  const still = (i) => { const s = stills[i] ||= picture(`${at}rest${i}-${big ? 'x' : set}.webp${v}`); return ready(s) ? s : null; };
  const sheet = (i) => { if (!paint.bends) return null; const s = sheets[i] ||= picture(`${at}rest${i}-f.webp${v}`); return ready(s) ? s : null; };
  // A phone keeps the packed frames and unpacks a few of them ahead of the camera, off the main thread.
  const load = async (i) => { // coarse frames first, so an early scroll already has something to show
    if (reels[i]) return reels[i].done;
    const order = [], seen = new Set(), frames = Array(COUNT), open = new Map();
    for (const step of tall ? [32, 16, 8, 4, 2, 1] : [32, 16, 8, 4]) for (let k = 0; k < COUNT; k += step) if (!seen.has(k)) { seen.add(k); order.push(k); }
    let next = 0;
    const pull = async () => {
      while (next < order.length) {
        const k = order[next++], url = `${at}fly${i}-${set}-${k}.webp${v}`;
        if (tall) frames[k] = await fetch(url).then((r) => r.ok ? r.blob() : null).catch(() => null);
        else { const img = frames[k] = picture(url); await new Promise((ok) => { img.addEventListener('load', ok); img.onerror = ok; }); }
      }
    };
    reels[i] = { frames, open, done: Promise.all(Array.from({ length: 10 }, pull)) };
    return reels[i].done;
  };
  const unpack = (i, k) => {
    const r = reels[i], b = r?.frames[k]; if (!b || r.open.has(k)) return;
    r.open.set(k, null);
    createImageBitmap(b).then((m) => { if (r.open.has(k)) { r.open.set(k, m); wake(); } else m.close(); }).catch(() => { r.open.delete(k); r.frames[k] = null; });
  };
  const near = (i) => { // at a stop: the first frames of the flight ahead and the last ones of the flight behind
    if (!tall) return;
    for (const n in reels) if (n != i && n != i - 1) { reels[n].open.forEach((m) => m?.close()); reels[n].open.clear(); }
    for (let k = 0; k < 7; k++) { unpack(i, k); unpack(i - 1, COUNT - 1 - k); }
  };
  const frame = (i, t) => {
    const r = reels[i]; if (!r) return null;
    const want = Math.round(clamp(t) * (COUNT - 1)), way = Math.sign(want - (r.last ?? want)), f = r.frames, moved = want !== r.last; r.last = want;
    if (tall) {
      for (let k = 0; k < 9; k++) unpack(i, want + (way || 1) * k);
      if (moved) r.open.forEach((m, k) => { if (m && Math.abs(k - want) > 10) { m.close(); r.open.delete(k); } });
    } else if (moved) for (let k = 1; way && k < 5; k++) f[want + way * k]?.decode?.().catch(() => {});
    const at = tall ? (k) => r.open.get(k) : (k) => ready(f[k]) && f[k];
    for (let d = 0; d < COUNT; d++) { const m = at(want - d) || at(want + d); if (m) return m; }
    return null;
  };

  /* ---------- Videos: they play under the canvas and are painted on it ---------- */
  const clips = {};
  const prepare = (e) => { e.muted = e.playsInline = true; e.preload = 'auto'; e.tabIndex = -1; for (const a of ['muted', 'playsinline', 'disablepictureinpicture', 'disableremoteplayback']) e.setAttribute(a, ''); e.setAttribute('aria-hidden', 'true'); };
  const clip = (name) => {
    if (clips[name]) return clips[name];
    const e = clips[name] = document.createElement('video'), url = `${at}${name}-${av1 && !thin ? 'x' : set}.mp4${v}`, fly = name.startsWith('fly');
    prepare(e); e.loop = !fly; e.fly = fly;
    // Flights are wound back and forth, so they are fetched whole. So are the loops on a phone, which preloads nothing by itself.
    if (fly || tall && name !== 'rest1') e.ready = fetch(url).then((r) => r.blob()).then((b) => { e.src = URL.createObjectURL(b); }).catch(() => { e.src = url; });
    else { e.src = url; e.ready = new Promise((ok) => { for (const n of ['canplaythrough', 'error']) e.addEventListener(n, ok, { once: true }); setTimeout(ok, tall ? 2500 : 9000); }); }
    e.addEventListener('seeked', () => { e.at = e.currentTime; e.fresh = true; wake(); });
    e.addEventListener('loadeddata', wake);
    stage.insertBefore(e, canvas);
    return e;
  };
  // A browser stumbles when it rewinds a looped video. So the loop has a twin that waits on the first frame
  // and takes over at the last one; then the two change places.
  let twin = null, refused = false, lead = .05; // how long before the end the twin is started: learnt on the way, every machine needs its own
  const first = (e) => e.requestVideoFrameCallback ? 0 : undefined;
  const pair = (e, name) => {
    if (thin && !tall) return;
    if (!twin) { twin = document.createElement('video'); prepare(twin); twin.addEventListener('seeked', () => { wake(); }); stage.insertBefore(twin, canvas); }
    if (twin.name === name) return;
    const n = twin; n.name = name; n.due = false; n.src = e.src;
    if (tall) n.play().then(() => { if (!n.due) { n.pause(); n.currentTime = 0; } }).catch(() => {}); // a phone loads a video only when it is asked to play
  };
  const turn = (e, name) => {
    const n = twin, alone = () => { e.loop = true; if (e.ended) e.play().catch(() => {}); return e; };
    if (!n || n.name !== name || n === e || n.readyState < 3 || !e.duration) return alone();
    e.loop = false; const rest = e.ended ? 0 : e.duration - e.currentTime; if (e.ended) e.over ||= performance.now(); else e.over = 0;
    if (!n.due && rest < lead) { if (!n.paused || n.seeking || n.currentTime > .001) return alone(); n.due = true; n.play().catch(() => { n.due = false; alone(); }); }
    if (!n.due || !(rest < .012 || n.currentTime > .034)) return e;
    const early = e.ended ? n.currentTime - (performance.now() - e.over) / 1000 : rest + n.currentTime; lead = clamp(lead - early * .6, .012, .3);
    clips[name] = n; twin = e; Object.assign(e, { name, on: false, due: false }); e.pause(); e.currentTime = 0;
    Object.assign(n, { on: true, due: false, news: true, fresh: true, frameAt: first(n) }); return n;
  };
  const paused = () => calm || document.querySelector('.motion-toggle.is-paused');
  // Tells when the loop has a new frame, so that the same one is not painted twice.
  const follow = (e) => { if (!e.requestVideoFrameCallback || e.following) return; e.following = true; const f = (at, m) => { e.frameAt = m.mediaTime; e.news = true; e.seenAt = performance.now(); if (e.on) e.requestVideoFrameCallback(f); else e.following = false; }; e.requestVideoFrameCallback(f); };
  let on = 0, bend = null, painted = 0, cut = false; // the loop that plays, and the one being left
  const play = (i) => {
    const name = `rest${i}`; let e = clip(name);
    if (on !== i) { stop(); on = i; e.on = true; e.fresh = false; e.frameAt = first(e); if (e.readyState > 0) { if (e.currentTime > .001) e.currentTime = 0; else e.fresh = true; } }
    if (paused()) { if (!e.paused) e.pause(); }
    else { if (e.readyState > 3) pair(e, name); const was = e; e = turn(e, name); if (e === was && e.paused && !e.ended && !refused) e.play().catch((x) => { if (x.name === 'NotAllowedError') refused = true; }); }
    follow(e);
    return e.readyState > 1 && (e.fresh || e.currentTime > 0 && !e.seeking) ? e : null;
  };
  const stop = () => {
    if (!on) return; const e = clip(`rest${on}`); e.on = false; e.pause(); on = 0;
    if (twin?.due) { twin.due = false; twin.pause(); twin.currentTime = 0; }
    setTimeout(() => { if (!e.on && e.currentTime > .001) e.currentTime = 0; }, 1200); // ready for the way back
  };

  /* ---------- One frame of the page ---------- */
  let was = null, stale = true, left = -1e9, rest = 0;
  const melt = (src, now) => (src.tagName === 'VIDEO' ? src.readyState > 1 : size(src)[0] > 0) ? { key: `in:${now}`, src, start: now, n: 0, time: LAND } : null;
  function tick(now) {
    let again = false;
    const box = root.getBoundingClientRect(), goal = clamp(-box.top / h + SKIP, SKIP, LENGTH), seen = box.top < innerHeight && box.bottom > 0;
    const dt = Math.min(48, now - last || 16) / 1000; last = now;
    if (cut && was && !calm) bend = melt(was, now);
    if (p === null || calm || cut || Math.abs(goal - p) > 2 * (REST + FLY)) { p = goal; speed = 0; cut = false; }
    else { // the camera has weight: it speeds up and slows down, however the wheel jerks
      const k = tall ? 17 : 9.5, n = Math.ceil(dt / .008), s = dt / n;
      for (let j = 0; j < n; j++) { speed += (k * k * (goal - p) - 2 * k * speed) * s; p += speed * s; }
      if (Math.abs(goal - p) < .0008 && Math.abs(speed) < .004) { p = goal; speed = 0; } else again = true;
    }
    let i = clamp(Math.floor(p / (REST + FLY)) + 1, 1, STOPS), t = i < STOPS ? part(p, from(i) + REST, from(i + 1)) : 0;
    if (calm) { if (t > .5) i++; t = 0; }
    t = t * .5 + soft(t) * .5; // the clips have a soft start and end of their own
    if (seen && h) {
      let img = null;
      if (t > 0) {
        if (on) { // the loop is left: from its last frame the picture bends into the flight
          const e = clips[`rest${on}`], n = on;
          bend = e?.readyState > 1 && !calm ? { key: `${n}:${now}`, src: e, start: now, n, place: (e.frameAt ?? e.currentTime) * 24 / info[n].every } : null;
          if (bend && info[n].quick.some(([a, b]) => bend.place > a - 1 && bend.place < b + 1)) bend.time = BEND / 2; // too far to bend: a quick move instead
          if (bend) left = now;
          stop();
        }
        const since = (now - left) / BEND; if (since < 2.4) { t *= soft(clamp((since - .8) / 1.6)); again = true; } // the camera waits until the hands are back in their place
        if (!tall) { // wind the flight: one seek at a time, always to the latest place
          const e = clip(`fly${i}`);
          if (e.readyState > 0 && e.duration) { const to = Math.min(e.duration - .03, t * e.duration); if (Math.abs(e.currentTime - to) > .02) { if (!e.seeking) e.currentTime = to; again = true; } if (e.readyState > 1 && Math.abs((e.at ?? -9) - to) < .5) img = e; }
        }
        img ||= frame(i, t) || still(t < .5 ? i : i + 1);
      } else {
        const landing = !on && !calm;
        img = calm ? still(i) : play(i) || still(i) || (i > 1 && frame(i - 1, 1));
        if (landing && on && was && was !== img && !bend) bend = melt(was, now);
      }
      const same = img && t === 0 && !bend && on && img === clips[`rest${on}`];
      if (same && !paused()) again = true;
      if (same && img === was && !stale && !img.news && now - (img.seenAt ?? 0) < 120) img = null; // nothing new to show
      if (img) {
        was = img; img.news = stale = false;
        const w = bend ? soft(clamp((now - bend.start) / (bend.time || BEND))) : 1, f = bend?.n && sheet(bend.n);
        paint.draw(img, bend && (paint.bends ? bend : bend.src), w, f ? { sheet: f, place: bend.place, count: info[bend.n].tiles, left: tall ? info[bend.n].left : 0 } : null);
        if (w < 1) again = true; else bend = null;
        if (!painted) { painted = 1; root.classList.add('is-ready'); }
      }
    } else if (on) stop();
    let dark = 0;
    beats.forEach((el, k) => {
      const a = from(k + 1), b = a + REST, o = k === 0 ? 1 - part(p, .28, .62) : k === STOPS - 1 ? part(p, a - .22, a + .02) : Math.min(part(p, a - .24, a), 1 - part(p, b - .02, b + .24));
      const x = calm ? +(k === i - 1) : o; dark = Math.max(dark, x);
      if (el.o !== x) { el.o = x; el.style.opacity = x; el.style.transform = calm ? '' : `translateY(${(p < a + REST / 2 ? 1 : -1) * (1 - x) * 22}px)`; el.style.visibility = x > .01 ? 'visible' : 'hidden'; }
      if (x > .5 !== el.typed && (x > .5 || x < .02)) { el.typed = x > .5; el.classList.toggle('is-in', el.typed); }
    });
    shade.style.opacity = track.style.opacity = dark; track.style.visibility = dark > .01 ? 'visible' : 'hidden'; // between the stops the picture is clean
    const here = t > .5 ? i + 1 : i; if (root.dataset.stop != here) root.dataset.stop = here; if (t === 0 && i !== rest) near(rest = i); ticks.forEach((a, k) => a.toggleAttribute('aria-current', k + 1 === here));
    if (again && seen) requestAnimationFrame(tick); else running = false;
  }
  function wake() { if (!running) { running = true; requestAnimationFrame(tick); } }

  /* ---------- The film never freezes between two stops: let go of the wheel and the camera flies on ---------- */
  let glide = 0, idle = 0, way = 1, lastY = scrollY, touching = false, own = -1;
  const halt = () => { cancelAnimationFrame(glide); glide = 0; };
  const fly = () => {
    if (calm || touching || glide || !h) return;
    const y0 = scrollY, x = (y0 - root.offsetTop) / h + SKIP, i = Math.floor(x / (REST + FLY)) + 1;
    if (x < SKIP || i >= STOPS || x <= from(i) + REST + .01 || x >= from(i + 1)) return;
    const end = way > 0 ? from(i + 1) + REST * .3 : from(i) + REST * .7, y1 = top(end), time = clamp(Math.abs(y1 - y0) / h / FLY, .25, 1) * 3300, t0 = performance.now();
    const step = (now) => { const t = clamp((now - t0) / time), e = t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2; own = Math.round(y0 + (y1 - y0) * e); scrollTo({ top: own, behavior: 'instant' }); glide = t < 1 ? requestAnimationFrame(step) : 0; };
    glide = requestAnimationFrame(step);
  };
  for (const n of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(n, () => { halt(); if (n === 'touchstart') touching = true; }, { passive: true });
  for (const n of ['touchend', 'touchcancel']) addEventListener(n, (e) => { refused = false; touching = e.touches.length > 0; clearTimeout(idle); idle = setTimeout(fly, 220); }, { passive: true });

  /* ---------- Loading: from where the reader is, forwards ---------- */
  const done = new Set(); let filling = false;
  const fill = async () => {
    if (filling || calm) { if (calm) for (let i = 1; i <= STOPS; i++) still(i); return; }
    filling = true;
    for (;;) {
      const i = clamp(Math.floor((p || 0) / (REST + FLY)) + 1, 1, STOPS);
      const line = [i, i + 1, i + 2, ...(thin ? [] : Array.from({ length: STOPS }, (_, k) => k + 1))].filter((n) => n <= STOPS && !done.has(n));
      if (!line.length) break;
      const n = line[0]; done.add(n);
      still(n); still(Math.min(STOPS, n + 1)); sheet(n);
      await clip(`rest${n}`).ready;
      if (n < STOPS) { await load(n); if (tall) near(rest); else clip(`fly${n}`); }
    }
    filling = false;
  };

  const measure = () => {
    const b = stage.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2, 2560 / b.width);
    h = b.height; canvas.width = Math.round(b.width * d); canvas.height = Math.round(h * d); paint.fit(); stale = true; wake();
  };
  new ResizeObserver(measure).observe(stage);
  addEventListener('scroll', () => {
    wake(); fill();
    if (scrollY !== lastY) { if (!glide) way = scrollY > lastY ? 1 : -1; lastY = scrollY; }
    if (glide && Math.abs(scrollY - own) > 3 * h / 100) halt(); // someone else is scrolling
    if (!glide) { clearTimeout(idle); idle = setTimeout(fly, 170); }
  }, { passive: true });
  document.addEventListener('click', (e) => { if (e.target.closest('.motion-toggle')) setTimeout(wake); });
  ticks.forEach((a, k) => a.addEventListener('click', (e) => { e.preventDefault(); halt(); cut = true; scrollTo({ top: k ? top(from(k + 1) + REST * .3) : root.offsetTop, behavior: 'instant' }); wake(); }));
  // the header is white over the film and black over the page
  new IntersectionObserver(([e]) => {
    document.body.classList.toggle('on-film', e.isIntersecting);
    document.querySelector('meta[name="theme-color"]').content = e.isIntersecting ? '#000000' : '#ffffff'; // the bars of a phone's browser follow the film
  }, { rootMargin: '0px 0px -94% 0px' }).observe(root);
  guard(); measure(); fill();
}
