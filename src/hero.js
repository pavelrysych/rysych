// The portrait is the product shot: pick a part and the picture moves in on it.
const hero = document.querySelector('[data-hero]');
const photo = hero.querySelector('.pic'), title = hero.querySelector('[data-title]'), text = hero.querySelector('[data-text]'), more = hero.querySelector('[data-more]');
const parts = [...hero.querySelectorAll('.part')];
const rest = { title: title.innerHTML, text: text.innerHTML };
const SAY = {
  eyes: { at: [.7065, .35], zoom: 2.7, title: 'Eyes', text: '30 years of looking. They notice the small thing that costs a lot.', link: 'See what is inside the eyes' },
  brain: { at: [.7065, .29], zoom: 2, title: 'Brain', text: 'Works out why people leave, and what that costs.', link: 'See what is inside the brain' },
  voice: { at: [.7065, .385], zoom: 2.5, title: 'Ears and mouth', text: 'Listen first, then say it so that everyone understands.', link: 'See who they talk to' },
  hands: { at: [.708, .765], zoom: 2.3, title: 'Hands', text: 'Draw it, shoot it, build it.', link: 'See what they have made', dark: true },
};
let open = null;
const show = (id) => {
  open = id === open ? null : id;
  const s = SAY[open];
  parts.forEach((p) => p.setAttribute('aria-pressed', String(p.dataset.part === open)));
  hero.classList.toggle('is-in', Boolean(s));
  document.body.classList.toggle('on-dark', Boolean(s?.dark));
  title.innerHTML = s ? s.title : rest.title;
  text.innerHTML = s ? s.text : rest.text;
  more.hidden = !s;
  if (s) { more.href = `#${open}`; more.textContent = s.link; }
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
