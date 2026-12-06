// "Tenun sendiri": add motifs to a small strip of songke, recolour it, save it as a PNG.
import { MOTIFS, motifSVG, tile, C } from './songke.js';

const loom = document.querySelector('.loom');
const strip = loom.querySelector('.loom-strip');
const palette = loom.querySelector('select');
const KINDS = ['ntala', 'ranggong', 'kaweng', 'runu', 'mata'];
const MAX = 12;
// Each palette maps the cloth's colours to another set; black stays black.
const PALETTES = {
  asli: {},
  senja: { [C.Y]: '#FF8C00', [C.M]: '#D7263D', [C.B]: '#FFD400', [C.G]: '#E0218A', [C.L]: '#FFD400' },
  malam: { [C.Y]: '#FAF7F2', [C.M]: '#3A87C8', [C.O]: '#3A87C8', [C.G]: '#A6D608', [C.R]: '#3A87C8' },
};
const recolour = c => PALETTES[palette.value][c] || c;
let woven = [];

function draw() {
  strip.innerHTML = woven.map(k => motifSVG(k, { frame: true })).join('');
  for (const r of strip.querySelectorAll('rect[fill]')) r.setAttribute('fill', recolour(r.getAttribute('fill')));
  strip.setAttribute('aria-label', woven.length ? `Kain dengan motif: ${woven.map(k => MOTIFS[k].name).join(', ')}` : 'Kain masih kosong');
  loom.querySelector('.loom-save').disabled = loom.querySelector('.loom-undo').disabled = !woven.length;
  loom.querySelectorAll('.loom-motifs button').forEach(b => (b.disabled = woven.length >= MAX));
}

loom.querySelector('.loom-motifs').innerHTML = KINDS.map(k =>
  `<button type="button" class="chip" data-kind="${k}"><span class="chip-mark">${motifSVG(k)}</span>${MOTIFS[k].name}</button>`).join('');
loom.querySelector('.loom-motifs').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || woven.length >= MAX) return;
  woven.push(b.dataset.kind);
  draw();
  const last = strip.lastElementChild;
  last.classList.add('weaving'); // rows appear one by one (css .weaving)
  last.scrollIntoView({ block: 'nearest', inline: 'nearest' });
});
loom.querySelector('.loom-undo').addEventListener('click', () => { woven.pop(); draw(); });
loom.querySelector('.loom-clear').addEventListener('click', () => { woven = []; draw(); });
palette.addEventListener('change', draw);

// PNG: the strip at 24 px per tile unit, with su'i bands top and bottom.
loom.querySelector('.loom-save').addEventListener('click', () => {
  const s = 24, tiles = woven.map(k => tile(k, true)), sui = tile('sui');
  const w = tiles.reduce((n, t) => n + t.tw, 0) * s, band = sui.th * s, h = tiles[0].th * s + band * 2;
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const x = cv.getContext('2d');
  x.fillStyle = C.K;
  x.fillRect(0, 0, w, h);
  // Edges are rounded to whole pixels so neighbouring cells meet without seams.
  const paint = (cells, ox, oy) => { for (const [cx, cy, cw, ch, c] of cells) {
    const x0 = Math.round(ox + cx * s), y0 = Math.round(oy + cy * s);
    x.fillStyle = recolour(c); x.fillRect(x0, y0, Math.round(ox + (cx + cw) * s) - x0, Math.round(oy + (cy + ch) * s) - y0);
  } };
  for (let ox = 0; ox < w; ox += sui.tw * s) { paint(sui.cells, ox, 0); paint(sui.cells, ox, h - band); }
  let ox = 0;
  for (const t of tiles) { paint(t.cells, ox, band); ox += t.tw * s; }
  cv.toBlob(b => {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: 'songke-ruteng.png' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
});

loom.hidden = false;
['ntala', 'ranggong', 'ntala'].forEach(k => woven.push(k)); // a small start, so the strip isn't empty
draw();
