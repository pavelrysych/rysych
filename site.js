document.querySelectorAll('.mobile-nav').forEach((menu) => {
  // the trigger says what it will do next
  const trigger = menu.querySelector('summary');
  menu.addEventListener('toggle', () => { if (trigger) trigger.textContent = menu.open ? 'Close' : 'Menu'; });
  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      menu.open = false;
    });
  });

  menu.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      menu.open = false;
      menu.querySelector('summary')?.focus();
    }
  });

  // Tabbing out of the open menu closes it, so its slab never covers the control that takes focus.
  // Taps are left to the pointerdown handler below: their relatedTarget is null.
  menu.addEventListener('focusout', (event) => {
    if (menu.open && event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
  });
});

// A tap anywhere outside the open menu closes it.
document.addEventListener('pointerdown', (event) => {
  document.querySelectorAll('.mobile-nav[open]').forEach((menu) => {
    if (!menu.contains(event.target)) menu.open = false;
  });
});

// iOS only applies :active styles when a touch listener exists.
document.addEventListener('touchstart', () => {}, { passive: true });

// Phones: the header gains a frosted band once the page moves, so text never runs under the pills.
// It stays put: hiding it on scroll fought in-app browsers (Telegram) whose own bars collapse while scrolling.
const siteHeader = document.querySelector('.site-header');
if (siteHeader) {
  let queued = false;
  const syncHeader = () => {
    queued = false;
    siteHeader.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  window.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(syncHeader);
  }, { passive: true });
  syncHeader();
}

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('[data-click-to-play]').forEach((player) => {
  const video = player.querySelector('video');
  const playButton = player.querySelector('.case-player__play');
  if (!video || !playButton) return;

  let hasStarted = false;
  playButton.hidden = false;
  // one play control before the first play; native controls take over once it runs
  video.controls = false;
  video.addEventListener('click', () => {
    if (!hasStarted) playButton.click();
  });
  video.addEventListener('playing', () => {
    hasStarted = true;
    video.controls = true;
    playButton.hidden = true;
    playButton.disabled = false;
  });
  playButton.addEventListener('click', async () => {
    playButton.disabled = true;
    try {
      await video.play();
    } catch {
      playButton.disabled = false;
    }
  });
  video.addEventListener('error', () => {
    video.controls = true;
    playButton.disabled = false;
    playButton.hidden = hasStarted;
  });
});

// Posters of films far down the page load only as the film comes near, so they don't compete with the first screen.
document.querySelectorAll('video[data-poster]').forEach((video) => {
  const reveal = () => {
    video.poster = video.dataset.poster;
    video.removeAttribute('data-poster');
  };
  if (!('IntersectionObserver' in window)) {
    reveal();
    return;
  }
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    reveal();
  }, { rootMargin: '800px 0px' }).observe(video);
});

// The looping films can be paused by hand as well as by the reduced-motion setting (WCAG 2.2.2).
// The choice is remembered from page to page; paused films stay on their posters and download nothing.
const autoplayFilms = document.querySelectorAll('video[data-case-autoplay]');
const filmSyncs = new Set();
let userPaused = false;
try {
  userPaused = window.localStorage.getItem('motion') === 'paused';
} catch {
  // storage blocked: films start playing, and the switch still works for this page
}

autoplayFilms.forEach((video) => {
  const lazy = video.hasAttribute('data-case-lazy');
  let nearViewport = !lazy;
  const syncPlayback = () => {
    const shouldPlay = !userPaused && !motionPreference.matches && nearViewport && !document.hidden;
    video.autoplay = shouldPlay;
    if (!shouldPlay) {
      video.pause();
      return;
    }
    const deferredSources = video.querySelectorAll('source[data-src]');
    if (deferredSources.length) {
      deferredSources.forEach((source) => {
        source.src = source.dataset.src;
        source.removeAttribute('data-src');
      });
      video.load();
    }
    video.play().catch((error) => {
      // iOS Low Power Mode refuses autoplay: hand the viewer the controls instead of a dead poster
      // (card previews marked data-quiet stay on their poster: the whole card is a link)
      if (error && error.name === 'NotAllowedError' && !video.hasAttribute('data-quiet')) video.controls = true;
    });
  };

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      nearViewport = entry.isIntersecting;
      syncPlayback();
    }, { rootMargin: '200px 0px' });
    observer.observe(video);
  } else {
    nearViewport = true;
  }
  filmSyncs.add(syncPlayback);
  syncPlayback();
  motionPreference.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
});

// The switch sits in the header of pages that have looping films; pages without them get no dead control.
// Under reduced motion the films never move, so the switch steps aside too.
if ((autoplayFilms.length || document.querySelector('[data-room]')) && siteHeader) {
  const icon = (name, path) => `<svg class="motion-toggle__${name}" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square"/></svg>`;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'motion-toggle';
  toggle.innerHTML = `${icon('pause', 'M5 3v10M11 3v10')}${icon('play', 'M4.5 2.5v11L13 8z')}<span class="motion-toggle__label"><span class="motion-toggle__verb">Pause</span><span class="motion-toggle__word"> motion</span></span>`;
  const verb = toggle.querySelector('.motion-toggle__verb');
  const render = () => {
    toggle.classList.toggle('is-paused', userPaused);
    verb.textContent = userPaused ? 'Play' : 'Pause';
  };
  const syncToggle = () => {
    toggle.hidden = motionPreference.matches;
  };
  toggle.addEventListener('click', () => {
    userPaused = !userPaused;
    try {
      if (userPaused) window.localStorage.setItem('motion', 'paused');
      else window.localStorage.removeItem('motion');
    } catch {
      // storage blocked: the choice holds for this page only
    }
    render();
    filmSyncs.forEach((sync) => sync());
    document.dispatchEvent(new CustomEvent('motionchange', { detail: { paused: userPaused } }));
  });
  render();
  syncToggle();
  motionPreference.addEventListener('change', syncToggle);
  siteHeader.insertBefore(toggle, siteHeader.querySelector('.mobile-nav'));
}

// The header turns solid once the room is behind.
const sheet = document.querySelector('.sheet');
if (sheet) {
  const mark = () => document.body.classList.toggle('past', sheet.getBoundingClientRect().top < 72);
  window.addEventListener('scroll', mark, { passive: true });
  mark();
}

// The case spine follows the part being read.
const spine = [...document.querySelectorAll('.spine a')];
if (spine.length) {
  const parts = spine.map((a) => document.querySelector(a.getAttribute('href')));
  const read = () => {
    let on = 0;
    parts.forEach((part, i) => { if (part.getBoundingClientRect().top < window.innerHeight * 0.5) on = i; });
    spine.forEach((a, i) => (i === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  window.addEventListener('scroll', read, { passive: true });
  read();
}

// Thinking sketches draw themselves when they come into view.
const sketches = [...document.querySelectorAll('[data-sketch]')];
if (sketches.length && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const pen = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    pen.unobserve(e.target);
    e.target.classList.replace('is-blank', 'is-drawn');
  }), { rootMargin: '0px 0px -22% 0px' });
  sketches.forEach((el) => { if (el.getBoundingClientRect().bottom < 0) return; el.classList.add('is-blank'); pen.observe(el); });
}
