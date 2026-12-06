// Kota Seribu Gereja: a coverflow row of church cards, and a <dialog> with a photo carousel for each church.
// Without JS the cards are a plain grid (css .cards).
const list = document.querySelector('.churches');
const items = [...list.children];
const dialog = document.querySelector('.church-dialog');
const track = dialog.querySelector('.cd-track');
const dots = dialog.querySelector('.cd-dots');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const behavior = () => (calm() ? 'auto' : 'smooth');
let data, active = 0, current = 0;
const load = () => (data ??= fetch('data/churches.json').then(r => r.json()));

list.classList.add('coverflow');
document.querySelector('.coverflow-controls').hidden = false;

// ---------- coverflow ----------
// --d is each card's distance from the centre, in card widths (0 = the active card). CSS scales and fades by it.
function measure() {
  const mid = list.scrollLeft + list.clientWidth / 2;
  let best = Infinity;
  items.forEach((li, i) => {
    const d = Math.abs(li.offsetLeft + li.offsetWidth / 2 - mid) / li.offsetWidth;
    li.style.setProperty('--d', Math.min(d, 2).toFixed(3));
    if (d < best) { best = d; active = i; }
  });
  items.forEach((li, i) => li.classList.toggle('is-active', i === active));
}
function go(i) {
  i = (i + items.length) % items.length;
  const li = items[i];
  list.scrollTo({ left: li.offsetLeft + li.offsetWidth / 2 - list.clientWidth / 2, behavior: behavior() });
  return li;
}
let raf = 0;
list.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure); }, { passive: true });
addEventListener('resize', () => go(active));

document.querySelectorAll('.coverflow-controls [data-step]').forEach(b =>
  b.addEventListener('click', () => go(active + Number(b.dataset.step))));

list.addEventListener('keydown', e => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  go(active + (e.key === 'ArrowRight' ? 1 : -1)).querySelector('.church-open').focus({ preventScroll: true });
});

items.forEach((li, i) => li.querySelector('.church-open').addEventListener('click', () => {
  if (i !== active) go(i); // a side card comes to the middle first
  else open(i, li);
}));

// Start with the first card in the middle, without animating.
requestAnimationFrame(() => { list.scrollLeft = 0; go(0); measure(); });

// ---------- dialog ----------
const srcset = p => p.w.map(w => `${p.src}-${w}.webp ${w}w`).join(', ');

async function fill(i) {
  const churches = await load();
  current = (i + churches.length) % churches.length;
  const c = churches[current];
  dialog.querySelector('#cd-name').textContent = c.name;
  dialog.querySelector('.cd-meta').textContent = [c.place, c.year].filter(Boolean).join(' · ');
  dialog.querySelector('.cd-text').textContent = c.text;
  track.innerHTML = c.photos.map((p, n) =>
    `<img src="${p.src}.jpg" srcset="${srcset(p)}" sizes="100vw" alt="${p.alt}" ${n ? 'loading="lazy"' : ''} data-credit="${p.credit || 'Foto dari situs versi lama'}"${p.link ? ` data-link="${p.link}" data-link-url="${p.link_url}"` : ''}>`).join('');
  dots.innerHTML = c.photos.map(() => '<span></span>').join('');
  track.scrollLeft = 0;
  photoChanged();
}

function photoChanged() {
  const n = Math.round(track.scrollLeft / (track.clientWidth || 1)); // 0 while the dialog is still closed
  [...dots.children].forEach((d, k) => d.classList.toggle('on', k === n));
  const img = track.children[n];
  const credit = dialog.querySelector('.cd-credit');
  credit.textContent = img ? img.dataset.credit : '';
  if (img?.dataset.link) credit.append(Object.assign(document.createElement('a'), { href: img.dataset.linkUrl, textContent: img.dataset.link }));
  track.setAttribute('aria-label', `Foto ${n + 1} dari ${track.children.length}`);
}
track.addEventListener('scroll', () => requestAnimationFrame(photoChanged), { passive: true });
const slide = dir => track.scrollBy({ left: dir * track.clientWidth, behavior: behavior() });
dialog.querySelector('.cd-prev').addEventListener('click', () => slide(-1));
dialog.querySelector('.cd-next').addEventListener('click', () => slide(1));
dialog.addEventListener('keydown', e => {
  if (e.target === track || e.target.closest('.cd-actions')) return;
  if (e.key === 'ArrowLeft') slide(-1);
  if (e.key === 'ArrowRight') slide(1);
});

async function open(i, li) {
  await fill(i);
  const cardImg = li.querySelector('img');
  const article = li.querySelector('article');
  if (!document.startViewTransition || calm()) { dialog.showModal(); return; }
  // Shared-element animation: the card photo grows into the carousel, the card slides to the bottom.
  cardImg.style.viewTransitionName = 'church-photo';
  article.style.viewTransitionName = 'church-card';
  const t = document.startViewTransition(() => {
    cardImg.style.viewTransitionName = article.style.viewTransitionName = '';
    track.firstElementChild.style.viewTransitionName = 'church-photo';
    dialog.querySelector('.cd-card').style.viewTransitionName = 'church-card';
    dialog.showModal();
  });
  t.finished.finally(() => {
    track.firstElementChild && (track.firstElementChild.style.viewTransitionName = '');
    dialog.querySelector('.cd-card').style.viewTransitionName = '';
  });
}

dialog.querySelectorAll('[data-church-step]').forEach(b => b.addEventListener('click', () => {
  fill(current + Number(b.dataset.churchStep));
  go(current + Number(b.dataset.churchStep)); // keep the row in step behind the dialog
}));
dialog.querySelector('.cd-close').addEventListener('click', () => dialog.close());
// Lightbox: photos fill the whole screen; Esc leaves full screen first.
const fullBtn = dialog.querySelector('.cd-full');
const setFull = on => { dialog.classList.toggle('is-full', on); fullBtn.setAttribute('aria-pressed', String(on)); };
fullBtn.addEventListener('click', () => setFull(!dialog.classList.contains('is-full')));
track.addEventListener('click', e => { if (e.target.tagName === 'IMG') setFull(!dialog.classList.contains('is-full')); });
dialog.addEventListener('cancel', e => { if (dialog.classList.contains('is-full')) { e.preventDefault(); setFull(false); } });
dialog.addEventListener('close', () => setFull(false));
dialog.querySelector('a[href="#peta"]').addEventListener('click', async () => {
  const id = (await load())[current].id;
  dialog.close();
  document.dispatchEvent(new CustomEvent('show-place', { detail: id }));
});
// "Lihat gereja" from a map pin.
document.addEventListener('open-church', async e => {
  const i = (await load()).findIndex(c => c.id === e.detail);
  if (i >= 0) open(i, items[i]);
});
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => go(current));
