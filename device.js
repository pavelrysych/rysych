// The homepage device. Four controls repair a bad sign-up form; six pads load the demo or a real project.
(() => {
  const root = document.querySelector('[data-device]');
  if (!root) return;
  const $ = (q) => document.querySelector(q);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  // most necessary first: the fader drops them from the end
  const FIELDS = ['Email', 'Password', 'First name', 'Country', 'Last name', 'Phone', 'Date of birth', 'City', 'Postcode', 'Street address', 'Confirm password', 'Confirm email', 'Company', 'How did you hear about us?'];
  const PLACE = ['First name', 'Last name', 'Email', 'Confirm email', 'Password', 'Confirm password', 'Phone', 'Date of birth', 'Country', 'City', 'Street address', 'Postcode', 'Company', 'How did you hear about us?'];
  const PROJECTS = {
    subskim: { lamp: 'SOLO', line: 'Subskim went from idea to live product, solo, with AI.', film: 'card-subskim', pos: '30% 40%' },
    admirals: { lamp: '-67%', line: 'At Admirals, winning a customer now costs 67% less.', film: 'card-admirals', pos: '10% 50%' },
    mechanism: { lamp: '+28%', line: 'Pettable’s onboarding conversion grew 28% in three months.', film: 'tile-mechanism', pos: '50% 3%' },
    metamap: { lamp: '2>15+', line: 'MetaMap grew from 2 checks to 15+ and stayed clear.', film: 'card-metamap', pos: '30% 50%' },
    'fundraise-up': { lamp: '2.8X', line: 'Fundraise Up’s donation form converted 2.8× better.', film: 'card-fundraise-up', pos: '0 50%' },
  };
  const state = { steps: 1, fields: 14, wait: false, words: false, project: null, at: 0 };

  /* ---------- The model. An illustration, not data: it rewards two or three fields per screen
     and charges for screens that have nothing left to ask. ---------- */
  const finished = () => {
    const per = state.fields / state.steps;
    const spare = Math.max(0, state.steps - Math.ceil(state.fields / 2));
    return Math.round(18 + (14 - state.fields) * 2.3 + 20 * Math.exp(-((Math.max(0, per - 2.5)) ** 2) / 14) - spare * 6 + (state.wait ? 8 : 0) + (state.words ? 7 : 0));
  };
  const advice = (n) => {
    const per = state.fields / state.steps;
    if (n >= 74) return 'Fixed. This was a demo, yours is more interesting.';
    if (state.steps > Math.ceil(state.fields / 2)) return 'Too many screens for so few questions. Turn the dial back.';
    if (state.fields > 8) return 'It asks for a lot before giving anything. Pull the fields down.';
    if (per > 3.5) return 'Still a wall of fields. Split it with the dial.';
    if (!state.words) return '“Submit” says nothing. Switch the button words.';
    if (!state.wait) return 'Press the button on the screen, then try the friendly wait.';
    return 'Close. Remove one more field.';
  };

  /* ---------- Lamps ---------- */
  const WIDE = {
    0: [14, 17, 17, 17, 17, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 6, 8, 16, 31], 3: [14, 17, 1, 6, 1, 17, 14], 4: [2, 6, 10, 18, 31, 2, 2],
    5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
    '%': [24, 25, 2, 4, 8, 19, 3], '+': [0, 4, 4, 31, 4, 4, 0], '-': [0, 0, 0, 31, 0, 0, 0], '.': [0, 0, 0, 0, 0, 12, 12], '>': [0, 4, 2, 31, 2, 4, 0],
    X: [0, 17, 10, 4, 10, 17, 0], S: [15, 16, 16, 14, 1, 1, 30], O: [14, 17, 17, 17, 17, 17, 14], L: [16, 16, 16, 16, 16, 16, 31],
  };
  const COLS = 45, ROWS = 9;
  const canvas = root.querySelector('canvas');
  const pen = canvas.getContext('2d');
  const now = new Float32Array(COLS * ROWS), want = new Float32Array(COLS * ROWS);
  const write = (text, x, y) => [...text].forEach((c, i) => (WIDE[c] || []).forEach((row, r) => {
    for (let b = 0; b < 5; b += 1) if (row & (16 >> b)) want[(y + r) * COLS + x + i * 6 + b] = 1;
  }));
  const paint = () => {
    const cell = canvas.width / COLS;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < now.length; i += 1) {
      const v = now[i];
      pen.fillStyle = `rgb(${40 + 215 * v},${41 + 121 * v},${37 + 50 * v})`;
      pen.beginPath();
      pen.arc((i % COLS + .5) * cell, (Math.floor(i / COLS) + .5) * cell, cell * (.33 + .07 * v), 0, 7);
      pen.fill();
    }
  };
  let frame = 0;
  const glow = () => {
    frame = 0;
    let moving = false;
    for (let i = 0; i < now.length; i += 1) {
      const gap = want[i] - now[i];
      if (Math.abs(gap) > .02 && !calm.matches) { now[i] += gap * (.1 + .16 * ((i * 7919) % 97) / 97); moving = true; } else now[i] = want[i];
    }
    paint();
    if (moving) frame = requestAnimationFrame(glow);
  };
  const lamps = () => {
    want.fill(0);
    if (state.project) {
      const t = PROJECTS[state.project].lamp;
      write(t, Math.round((COLS - t.length * 6 + 1) / 2), 1);
    } else {
      const n = finished();
      for (let i = 0; i < 100; i += 1) want[(2 + i % 5) * COLS + 1 + Math.floor(i / 5)] = i < n ? 1 : .16;
      write(`${n}%`, 27, 1);
    }
    if (!frame) frame = requestAnimationFrame(glow);
  };
  const size = () => {
    const w = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1));
    if (w && w !== canvas.width) { canvas.width = w; canvas.height = Math.round(w * ROWS / COLS); paint(); }
  };
  new ResizeObserver(size).observe(canvas);

  /* ---------- Screen ---------- */
  const form = root.querySelector('.form'), title = root.querySelector('.form__title'), box = root.querySelector('.form__fields');
  const bars = root.querySelector('.form__steps'), go = root.querySelector('.form__go'), wait = root.querySelector('.form__wait');
  const filmBox = root.querySelector('.form__film'), film = filmBox.querySelector('video');
  const nodes = new Map(PLACE.map((name) => {
    const el = document.createElement('span');
    el.className = 'field';
    el.textContent = name;
    return [name, el];
  }));
  const TITLES = ['Create your account', 'About you', 'Where you live', 'Nearly there', 'One more thing', 'Last one'];
  const screen = () => {
    const keep = new Set(FIELDS.slice(0, state.fields));
    const list = PLACE.filter((f) => keep.has(f));
    const steps = state.steps;
    const cut = (k) => Math.round(k * list.length / steps);
    state.at = Math.min(state.at, steps - 1);
    const shown = list.slice(cut(state.at), cut(state.at + 1));
    const before = new Map([...box.children].map((el) => [el, el.getBoundingClientRect()]));
    const roomy = shown.length <= 3, mid = shown.length <= 7;
    const css = form.style;
    css.setProperty('--cols', mid ? 1 : 2);
    if (mid && !roomy) css.setProperty('--cols', 2);
    css.setProperty('--box', roomy ? '46px' : mid ? '34px' : '21px');
    css.setProperty('--label', roomy ? '15px' : mid ? '13px' : '11px');
    css.setProperty('--title', roomy ? '28px' : mid ? '23px' : '16px');
    css.setProperty('--fgap', roomy ? '14px' : mid ? '11px' : '6px');
    css.setProperty('--fr', roomy ? '11px' : mid ? '7px' : '2px');
    css.setProperty('--go', roomy ? '50px' : mid ? '42px' : '28px');
    css.setProperty('--goText', roomy ? '16px' : '13px');
    css.setProperty('--w', roomy ? '340px' : mid ? '430px' : '100%');
    box.replaceChildren(...shown.map((f) => nodes.get(f)));
    if (!calm.matches) [...box.children].forEach((el) => {
      const a = before.get(el), b = el.getBoundingClientRect();
      el.getAnimations().forEach((x) => x.cancel());
      el.animate(a ? [{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }] : [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
    bars.style.visibility = steps > 1 ? 'visible' : 'hidden';
    bars.replaceChildren(...Array.from({ length: steps }, (_, i) => {
      const el = document.createElement('i');
      el.classList.toggle('is-done', i <= state.at);
      return el;
    }));
    title.textContent = shown.length ? TITLES[state.at] : 'Nothing left to ask here';
    const last = state.at === steps - 1;
    go.textContent = state.words ? (last ? 'Create my account' : 'Continue') : 'Submit';
    go.classList.toggle('is-clear', state.words);
  };
  let timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const stop = () => { timers.forEach(clearTimeout); timers = []; wait.hidden = true; };
  const showWait = (then) => {
    stop();
    wait.hidden = false;
    wait.innerHTML = state.wait ? '<div class="waitbar"><i></i></div><p>Saving your details, about two seconds</p>' : '<div class="spinner"></div>';
    later(then, state.wait ? 1800 : 3600);
  };
  go.addEventListener('click', () => {
    tock(1);
    if (state.at < state.steps - 1) { state.at += 1; screen(); return; }
    showWait(() => {
      wait.innerHTML = '<div class="tick"><svg viewBox="0 0 60 60" aria-hidden="true"><path d="m19 31 8 8 15-18" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></div><p class="is-big">You’re in</p>';
      later(() => { stop(); state.at = 0; screen(); }, 1900);
    });
  });

  /* ---------- Sound: four voices, each pulled out of tune by its fault ---------- */
  let audio = null;
  const soundButton = $('[data-sound]');
  const tune = () => {
    if (!audio) return;
    const t = audio.ctx.currentTime, quiet = Boolean(state.project);
    const bad = [Math.min(1, Math.max(0, (state.fields / state.steps - 2.5) / 9) + Math.max(0, state.steps - Math.ceil(state.fields / 2)) * .3), (state.fields - 4) / 10, state.wait ? 0 : 1, state.words ? 0 : 1];
    audio.voices.forEach((v, i) => v.detune.setTargetAtTime(quiet ? 0 : Math.max(0, bad[i]) * [-170, 140, -210, 190][i], t, .12));
    const mean = quiet ? 0 : bad.reduce((a, b) => a + Math.max(0, b), 0) / 4;
    audio.noise.gain.setTargetAtTime(mean * .16, t, .15);
    audio.filter.frequency.setTargetAtTime(2100 - mean * 1500, t, .15);
  };
  const tock = (k = 0) => {
    if (!audio) return;
    const { ctx, out } = audio, o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = 'triangle'; o.frequency.setValueAtTime(k ? 520 : 1300, t); o.frequency.exponentialRampToValueAtTime(140, t + .04);
    g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .05);
    o.connect(g).connect(out); o.start(t); o.stop(t + .06);
  };
  const silence = () => {
    if (audio) { const old = audio.ctx; audio.out.gain.setTargetAtTime(0, old.currentTime, .05); setTimeout(() => old.close(), 300); audio = null; }
    soundButton.setAttribute('aria-pressed', 'false');
    soundButton.textContent = 'Turn sound on';
  };
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (AudioCtx) {
    soundButton.hidden = false;
    soundButton.addEventListener('click', () => {
      if (audio) { silence(); return; }
      const ctx = new AudioCtx(), out = ctx.createGain(), filter = ctx.createBiquadFilter();
      out.gain.value = 0; out.gain.setTargetAtTime(.2, ctx.currentTime, .2); out.connect(ctx.destination);
      filter.type = 'lowpass'; filter.connect(out);
      const voices = [110, 164.81, 220, 277.18].map((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = i ? 'triangle' : 'sawtooth'; o.frequency.value = f; g.gain.value = i ? .22 : .12;
        o.connect(g).connect(filter); o.start();
        return o;
      });
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      const hiss = ctx.createBufferSource(), noise = ctx.createGain();
      hiss.buffer = buffer; hiss.loop = true; noise.gain.value = 0; hiss.connect(noise).connect(filter); hiss.start();
      audio = { ctx, out, filter, voices, noise };
      soundButton.setAttribute('aria-pressed', 'true');
      soundButton.textContent = 'Turn sound off';
      tune();
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden && audio) silence(); });
  }

  /* ---------- Everything that follows a change ---------- */
  const line = $('[data-line]'), note = $('[data-note]'), pads = [...root.querySelectorAll('.pad')];
  const dial = root.querySelector('.dial'), fader = root.querySelector('.fader');
  const ticks = root.querySelector('.dial__ticks');
  const ANGLE = (s) => -125 + (s - 1) * 50;
  for (let s = 1; s <= 6; s += 1) { const i = document.createElement('i'); i.style.setProperty('--a', `${ANGLE(s)}deg`); ticks.append(i); }
  const syncFilm = () => {
    const still = calm.matches || document.querySelector('.motion-toggle.is-paused');
    if (state.project && !still) film.play().catch(() => {}); else film.pause();
  };
  document.addEventListener('click', (e) => { if (e.target.closest('.motion-toggle')) syncFilm(); });
  const update = () => {
    const p = PROJECTS[state.project], n = finished();
    dial.style.setProperty('--turn', `${ANGLE(state.steps)}deg`);
    dial.setAttribute('aria-valuenow', state.steps);
    dial.setAttribute('aria-valuetext', `${state.steps} ${state.steps === 1 ? 'screen' : 'screens'}`);
    [...ticks.children].forEach((t, i) => t.classList.toggle('is-on', i < state.steps));
    $('[data-steps]').textContent = `${state.steps} ${state.steps === 1 ? 'screen' : 'screens'}`;
    fader.style.setProperty('--at', (14 - state.fields) / 11);
    fader.setAttribute('aria-valuenow', state.fields);
    fader.setAttribute('aria-valuetext', `${state.fields} fields`);
    $('[data-fields]').textContent = `${state.fields} fields`;
    root.querySelectorAll('.switch').forEach((s) => s.setAttribute('aria-checked', String(state[s.dataset.key])));
    pads.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.pad || null) === state.project)));
    form.hidden = Boolean(p);
    filmBox.hidden = !p;
    if (p) {
      const src = `/assets/${p.film}.mp4`;
      if (film.getAttribute('src') !== src) { film.poster = `/assets/${p.film}-poster.jpg`; film.src = src; }
      film.style.objectPosition = p.pos;
      line.textContent = p.line;
      note.innerHTML = `A real result. <a href="/work/${state.project}/">Open the case</a>`;
    } else {
      line.innerHTML = `This sign-up loses <b>${100 - n}</b> of every 100 people.${n >= 74 ? '' : ' Fix it.'}`;
      note.innerHTML = `${advice(n)} ${n >= 74 ? '<a href="mailto:rysych@gmail.com?subject=Our%20funnel">Email me about it</a>' : 'Demo numbers.'}`;
      screen();
    }
    syncFilm();
    lamps();
    tune();
  };
  const set = (key, value) => {
    const changed = state[key] !== value;
    if (!changed && !state.project) return;
    state[key] = value;
    state.project = null;
    state.at = 0;
    stop();
    tock();
    update();
  };

  const slider = (el, key, min, max, read, flip) => {
    el.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      e.preventDefault();
      el.focus({ preventScroll: true });
      el.setPointerCapture(e.pointerId);
      const move = (ev) => set(key, Math.min(max, Math.max(min, read(ev))));
      const end = () => { el.removeEventListener('pointermove', move); };
      move(e);
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', end, { once: true });
      el.addEventListener('pointercancel', end, { once: true });
    });
    el.addEventListener('keydown', (e) => {
      const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
      const to = e.key === 'Home' ? min : e.key === 'End' ? max : by ? state[key] + by : null;
      if (to === null) return;
      e.preventDefault();
      set(key, Math.min(max, Math.max(min, to)));
    });
  };
  slider(dial, 'steps', 1, 6, (e) => {
    const r = dial.getBoundingClientRect();
    let a = Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)) * 180 / Math.PI;
    if (Math.abs(a) > 155) a = state.steps > 3 ? 125 : -125;
    return Math.round((a + 125) / 50) + 1;
  });
  slider(fader, 'fields', 3, 14, (e) => {
    const r = fader.getBoundingClientRect();
    return Math.round(14 - 11 * (e.clientY - r.top - 19) / (r.height - 38));
  });
  root.querySelectorAll('.switch').forEach((s) => s.addEventListener('click', () => {
    const key = s.dataset.key;
    set(key, !state[key]);
    if (key === 'wait') showWait(stop);
  }));
  pads.forEach((b) => b.addEventListener('click', () => {
    state.project = b.dataset.pad || null;
    stop();
    tock(1);
    update();
  }));

  size();
  update();
})();
