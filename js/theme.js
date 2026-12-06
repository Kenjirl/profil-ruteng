// Theme button: switches light/dark and remembers the choice. The script in <head> applies it before first paint.
const html = document.documentElement;
const btn = document.querySelector('.theme-toggle');
const system = matchMedia('(prefers-color-scheme: dark)');
const metas = document.querySelectorAll('meta[name="theme-color"]');

function set(theme) {
  html.dataset.theme = theme;
  const dark = theme === 'dark';
  btn.setAttribute('aria-pressed', String(dark));
  metas.forEach(m => m.setAttribute('content', dark ? '#231F20' : '#FAF7F2')); // browser bar follows the page
}

btn.hidden = false;
set(html.dataset.theme);
btn.addEventListener('click', () => {
  const next = html.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('theme', next);
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return set(next);
  // The new theme spreads out in a circle from the button (css ::view-transition, html.theme-switch).
  const r = btn.getBoundingClientRect();
  html.style.setProperty('--tx', `${r.left + r.width / 2}px`);
  html.style.setProperty('--ty', `${r.top + r.height / 2}px`);
  html.classList.add('theme-switch');
  document.startViewTransition(() => set(next)).finished.finally(() => html.classList.remove('theme-switch'));
});
// Until the visitor picks, keep following the system setting.
system.addEventListener('change', e => { if (!localStorage.getItem('theme')) set(e.matches ? 'dark' : 'light'); });
