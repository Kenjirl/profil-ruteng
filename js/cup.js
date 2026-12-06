// Kopi: a pixel cup that fills as you scroll through the section; steam rises once it's full enough.
// Clicking it empties the cup and pours it again, up to the level scrolling gives.
const cup = document.querySelector('.cup');
const section = document.querySelector('#kopi');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// 16 × 16 grid. c = cup (paper), h = handle, s = saucer; the inside (rows 6–12, cols 3–10) holds coffee.
const ROWS = [
  '................', '................', '................', '................', '................',
  '..cccccccccc....', '..c........c....', '..c........chh..', '..c........c..h.', '..c........c..h.',
  '..c........chh..', '..c........c....', '..c........c....', '...cccccccc.....', '.ssssssssssss...', '................',
];
const INSIDE = { top: 6, bottom: 12, left: 3, right: 10 };
const COL = { c: '#FAF7F2', h: '#FAF7F2', s: '#FF8C00' };
let svg = '<svg viewBox="0 0 16 16" shape-rendering="crispEdges">';
ROWS.forEach((row, y) => [...row].forEach((ch, x) => { if (COL[ch]) svg += `<rect x="${x}" y="${y}" width="1" height="1" fill="${COL[ch]}"/>`; }));
for (let y = INSIDE.top; y <= INSIDE.bottom; y++) svg += `<rect class="coffee" data-row="${y}" x="${INSIDE.left}" y="${y}" width="${INSIDE.right - INSIDE.left + 1}" height="1"/>`;
// Steam: songke-coloured pixels that drift up (css).
[[4, 4, '#FFD400'], [6, 3, '#E0218A'], [8, 4, '#FFD400'], [5, 1, '#FF8C00'], [7, 2, '#FAF7F2'], [9, 1, '#E0218A']]
  .forEach(([x, y, c], i) => (svg += `<rect class="steam" x="${x}" y="${y}" width="1" height="1" fill="${c}" style="--i:${i}"/>`));
cup.innerHTML = svg + '</svg>';
const coffee = [...cup.querySelectorAll('.coffee')].reverse(); // bottom row first

function fill(k) {
  const n = Math.round(k * coffee.length);
  coffee.forEach((r, i) => r.classList.toggle('on', i < n));
  cup.classList.toggle('steaming', k > 0.6);
}
let pouring = 0;
// 0 when the section's top reaches the bottom of the screen, 1 when its middle reaches the top third.
function level() {
  const r = section.getBoundingClientRect();
  return Math.min(Math.max((innerHeight - r.top) / (r.height / 2 + innerHeight * 2 / 3), 0), 1);
}
cup.addEventListener('click', () => {
  clearInterval(pouring);
  let n = 0;
  fill(0);
  pouring = setInterval(() => {
    const target = calm.matches ? 1 : level(); // the same level scrolling gives (always full under reduced motion)
    if (n < Math.round(target * coffee.length)) fill(++n / coffee.length);
    else { clearInterval(pouring); pouring = 0; fill(target); }
  }, 160);
});
function onScroll() {
  if (!pouring) fill(level());
}
if (calm.matches) fill(1);
else {
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { onScroll(); ticking = false; });
  }, { passive: true });
  onScroll();
}
