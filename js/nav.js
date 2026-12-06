// Small screens: the section links fold into a Menu button (css .has-menu). Without JS they stay a scrollable row.
const header = document.querySelector('.site-header');
const toggle = header.querySelector('.nav-toggle');
const small = matchMedia('(max-width: 999px)');

header.classList.add('has-menu');
toggle.hidden = false;

const setOpen = open => {
  header.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
};
toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
header.querySelector('nav').addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && header.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
});
document.addEventListener('click', e => { if (!header.contains(e.target)) setOpen(false); });
small.addEventListener('change', () => setOpen(false));
