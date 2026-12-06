// Side stripes follow the section in view; the same observer marks the active nav link.
const MOTIF_FOR = {
  top:      ['ntala', 'ranggong'],
  profil:   ['ntala', 'ranggong'],
  penduduk: ['ranggong', 'runu'],
  peta:     ['runu', 'kaweng'],
  gereja:   ['ntala', 'mata'],
  songke:   ['mata', 'kaweng'],
  caci:     ['kaweng', 'ranggong'],
  kopi:     ['runu', 'ntala'],
  sekitar:  ['ranggong', 'mata'],
};
// Set the variables on the stripes themselves, not the root: a root change restyles the whole page every scroll
// frame, and Safari then repaints the map's large masks (flicker).
const stripes = [...document.querySelectorAll('.stripe-left, .stripe-right')];
const setVar = (k, v) => stripes.forEach(el => el.style.setProperty(k, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const links = new Map([...document.querySelectorAll('.site-header nav a')].map(a => [a.hash.slice(1), a]));

function show(id) {
  for (const [key, a] of links) key === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  if (calm.matches) return; // motifs stay put under reduced motion
  const [l, r] = MOTIF_FOR[id] || MOTIF_FOR.top;
  setVar('--stripe-l', `var(--m-${l})`);
  setVar('--stripe-r', `var(--m-${r})`);
}

// A section counts as "in view" when it crosses the middle band of the screen.
const io = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) show(e.target.id);
}, { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('section[id]').forEach(s => io.observe(s));

// The cloth drifts slowly with the scroll; the back-to-top button appears after the hero.
const toTop = document.querySelector('.to-top');
let ticking = false;
addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    if (!calm.matches) setVar('--shift', `${Math.round(scrollY * -0.15)}px`);
    toTop?.classList.toggle('is-hidden', scrollY < 600);
    ticking = false;
  });
}, { passive: true });
toTop?.classList.toggle('is-hidden', scrollY < 600);
