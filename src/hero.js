// The portrait is the product shot: pick a part and the picture moves in on it.
const hero = document.querySelector('[data-hero]');
const photo = hero.querySelector('.pic'), title = hero.querySelector('[data-title]'), text = hero.querySelector('[data-text]'), more = hero.querySelector('[data-more]');
const parts = [...hero.querySelectorAll('.part')];
const rest = { title: title.innerHTML, text: text.innerHTML };
const SAY = {
  eyes: { at: [.7085, .354], zoom: 2.5, title: 'Eyes', text: 'Notice the small thing that costs a lot.', dark: false },
  brain: { at: [.7085, .29], zoom: 1.9, title: 'Brain', text: 'Works out why people leave, and what that costs.', dark: false },
  hands: { at: [.713, .762], zoom: 2.2, title: 'Hands', text: 'Design it, then build it.', dark: true },
};
let open = null;
const show = (id) => {
  open = id === open ? null : id;
  const s = SAY[open];
  parts.forEach((p) => p.setAttribute('aria-pressed', String(p.dataset.part === open)));
  hero.classList.toggle('is-in', Boolean(s));
  hero.classList.toggle('is-dark', Boolean(s?.dark));
  title.innerHTML = s ? s.title : rest.title;
  text.innerHTML = s ? s.text : rest.text;
  more.hidden = !s;
  if (s) { more.href = `#${open}`; more.textContent = `See what the ${open} ${open === 'brain' ? 'does' : 'do'}`; }
  if (!s) { photo.style.transform = ''; photo.style.removeProperty('--z'); return; }
  const w = hero.clientWidth, h = hero.clientHeight, tall = w < 761;
  const x = photo.offsetLeft, y = photo.offsetTop, pw = photo.offsetWidth, ph = photo.offsetHeight, z = tall ? s.zoom * .8 : s.zoom;
  const goal = [w * (tall ? .5 : .68), h * (tall ? .56 : .5)];
  const limit = (v, min) => Math.min(0, Math.max(min, v)); // never show past the edge of the picture
  const tx = limit(goal[0] - s.at[0] * pw * z, w - pw * z) - x, ty = limit(goal[1] - s.at[1] * ph * z, h - ph * z) - y;
  photo.style.transform = `translate(${tx}px, ${ty}px) scale(${z})`;
  photo.style.setProperty('--z', z);
};
parts.forEach((p) => p.addEventListener('click', () => show(p.dataset.part)));
hero.addEventListener('click', (e) => { if (open && !e.target.closest('a, button')) show(open); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) show(open); });
addEventListener('resize', () => { if (open) show(open); });
