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
  set(next);
});
// Until the visitor picks, keep following the system setting.
system.addEventListener('change', e => { if (!localStorage.getItem('theme')) set(e.matches ? 'dark' : 'light'); });
