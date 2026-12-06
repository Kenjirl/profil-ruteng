// Penduduk: one songke-pixel person per 1,000 residents and a year slider.
// Numbers come from data/population.json; the table in the page is the text version of the same data.
const section = document.querySelector('#penduduk');
const people = section.querySelector('.people');
const grid = people.querySelector('.people-grid');
const slider = people.querySelector('#year');
const out = people.querySelector('.people-count');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = n => n.toLocaleString('id-ID');

// 5 × 7 pixel person: head, songke shoulders, woven sarong, legs.
const PERSON = ['.WWW.', '.WWW.', 'OOOOO', 'O.M.O', '.YMY.', '.MYM.', '.Y.Y.'];
const COL = { W: '#FAF7F2', O: '#FF8C00', M: '#E0218A', Y: '#FFD400' };
const personSVG = PERSON.flatMap((row, y) => [...row].map((c, x) =>
  c === '.' ? '' : `<rect x="${x}" y="${y}" width="1" height="1" fill="${COL[c]}"/>`)).join('');
const person = () => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 5 7');
  s.setAttribute('shape-rendering', 'crispEdges');
  s.innerHTML = personSVG;
  return s;
};

let years, shown = 0, counting = 0;

function countTo(target) {
  cancelAnimationFrame(counting);
  const from = shown, t0 = performance.now(), ms = calm() ? 0 : 600;
  const step = now => {
    const k = ms ? Math.min((now - t0) / ms, 1) : 1;
    shown = Math.round(from + (target - from) * (1 - (1 - k) ** 3));
    out.firstChild.textContent = fmt(shown);
    if (k < 1) counting = requestAnimationFrame(step);
  };
  counting = requestAnimationFrame(step);
}

function render() {
  const y = years[slider.value];
  const want = Math.round(y.people / 1000);
  slider.setAttribute('aria-valuetext', `${y.year}: ${y.approx ? 'sekitar ' : ''}${fmt(y.people)} jiwa`);
  out.innerHTML = `<span></span> jiwa <small>${y.year} · ${y.kind}</small>`;
  out.firstChild.textContent = fmt(shown);
  countTo(y.people);
  // Add or remove people from the end so the change is visible as a few figures popping in or out.
  const live = [...grid.children].filter(p => !p.classList.contains('leaving'));
  for (let i = live.length; i < want; i++) {
    const p = person();
    p.classList.add('entering');
    p.style.animationDelay = `${(i - live.length) * 40}ms`;
    grid.append(p);
  }
  for (const p of live.slice(want)) {
    if (calm()) { p.remove(); continue; }
    p.style.animationDelay = ''; // drop the entry stagger, or the first slide waits up to ~3s
    p.classList.add('leaving');
    p.addEventListener('animationend', () => p.remove(), { once: true });
  }
}

// Load at once, not on scroll: showing the chart late grew the page and made menu links (e.g. #peta) land short.
fetch('data/population.json').then(r => r.json()).then(d => {
  years = d.years;
  people.hidden = false;
  slider.addEventListener('input', render);
  render();
});
