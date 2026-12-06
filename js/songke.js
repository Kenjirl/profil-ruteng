// Code © 2026 Benedict K Lehot. The songke motifs it draws are traditional Manggarai designs, shared cultural heritage owned by no one.
// Songke motifs as pixel grids (plan/RESEARCH.md §5). Ported from the design canvas Motif.dc.html.
// Tiles are exposed as CSS custom properties (--m-*), so stripes, dividers and backgrounds stay plain CSS.

export const C = { Y: '#FFD400', M: '#E0218A', O: '#FF8C00', G: '#22B14C', B: '#3A87C8', W: '#FAF7F2', L: '#A6D608', R: '#D7263D', K: '#231F20' };

export const MOTIFS = {
  ntala:    { name: 'Ntala',       arti: 'Bintang',     makna: 'Harapan dan doa baik, setinggi bintang. Dari ungkapan "porong langkas haeng ntala".' },
  ranggong: { name: 'Ranggong',    arti: 'Laba-laba',   makna: 'Kejujuran dan kerja keras, seperti laba-laba yang tekun. Mengingatkan pada sawah lingko yang berbentuk jaring.' },
  kaweng:   { name: 'Wela kaweng', arti: 'Bunga kaweng', makna: 'Ikatan manusia dengan alam. Kaweng adalah tanaman obat untuk ternak.' },
  runu:     { name: 'Wela runu',   arti: 'Bunga kecil', makna: 'Orang Manggarai seperti bunga kecil, tetapi tetap menjadi sumber keindahan. Setiap hidup ada gunanya.' },
  mata:     { name: 'Mata manuk',  arti: 'Mata ayam',   makna: 'Tuhan melihat setiap perbuatan. Juga martabat dan keanggunan bagi pemakainya.' },
  sui:      { name: "Su'i (Ju'i)", arti: 'Garis tepi',  makna: 'Segala sesuatu ada akhirnya. Juga batas aturan adat yang tidak boleh dilanggar.' },
};

// Shapes are redrawn by hand from the @bukuakuid illustration (instagram.com/p/DNw_mZc3mmN), measured, not traced.
// Each motif has its own grid of n × n cells (n odd, centred on 0) filling the same 11 × 11 area, so finer motifs
// just get smaller cells. at(dx, dy) returns the colour of one cell or null.
const tri = (e, k) => Math.abs(e) <= k && (k - e) % 2 === 0; // one checker row of a small triangle
const inRect = (x, y, x0, x1, y0, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

// Wela kaweng, one unit, in a frame turned 45° (stroke = 3). The ring's top bar runs left into a hook (A);
// the mirror images of A (transpose and point reflection) give the other three, so the unit has no spin.
const KAWENG_A = [[-19.5, 6.5, -6.5, -3.5], [-19.5, -16.5, -6.5, 8.5], [-19.5, -10.5, 5.5, 8.5], [-13.5, -10.5, 0.5, 8.5]];
function kawengUnit(X, Y) {
  const i = (X + Y) / 5.9, j = (Y - X) / 5.9, m = Math.max(Math.abs(i), Math.abs(j));
  if (m <= 6.5 && m > 3.5) return true;
  return [[i, j], [j, i], [-i, -j], [-j, -i]].some(([x, y]) => KAWENG_A.some(r => inRect(x, y, ...r)));
}
const KAWENG_UNITS = [[0, -128, 'W'], [0, 128, 'W'], [-141, 0, 'R'], [141, 0, 'R']];

// Wela runu, top-left upright petal (px, centre 0): a vertical inner edge, two 45° edges and a steep outer edge.
const runuPetal = (X, Y) => X <= -20 && X - Y >= 12 && X - Y <= 98 && 66 * X + 23 * Y >= -11020;

const lobe = a => a >= 5 && a <= 12 || a >= 25 && a <= 28 ? 1 : a >= 13 && a <= 15 || a >= 22 && a <= 24 ? 4 : a >= 16 && a <= 21 ? 7 : -1;

const SHAPES = {
  // Six small checker triangles in a star: yellow up, magenta down. Threads are 1 wide and 2 tall.
  ntala: { n: 31, at(dx, dy) {
    if ([[0, -3], [0, 2], [-1, -1], [1, -1], [-1, 0], [1, 0]].some(([x, y]) => x === dx && y === dy)) return C.W;
    if (dy === 15) return null;
    const m = (dy + 15) >> 1, e = Math.abs(dx) - 7;
    if (m <= 3) return tri(dx, m) ? C.Y : null;
    if (m >= 11) return tri(dx, 14 - m) ? C.M : null;
    if (m <= 6) return tri(e, 7 - m) ? C.M : null;
    return tri(e, m - 7) ? C.Y : null;
  } },
  // Four stepped blue arms around a checker body, four thin yellow legs ending in little flowers. 3 cells = 1 thread.
  ranggong: { n: 57, at(dx, dy) {
    const ax = Math.abs(dx), ay = Math.abs(dy);
    if (ax <= 4 && ay <= 4) return (Math.round(dx / 3) + Math.round(dy / 3)) % 2 ? null : C.B;
    if (ax <= lobe(ay) || ay <= lobe(ax)) return C.B;
    if (Math.abs(Math.abs(ax - 14) - 1.5) + Math.abs(Math.abs(ay - 14) - 1.5) <= 2.6) return C.Y;
    return ax === ay && ax >= 5 && ax <= 17 ? C.Y : null;
  } },
  // White units above and below, red to the sides, four notched red diamonds in the middle.
  kaweng: { n: 69, at(dx, dy) {
    const X = dx * 6.7, Y = dy * 6.7;
    for (const [d, e] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
      if (Math.abs(X - 32 * d) + Math.abs(Y - 32 * e) <= 24 && Math.abs(X - 8 * d) + Math.abs(Y - 8 * e) > 16) return C.R;
    }
    for (const [ux, uy, c] of KAWENG_UNITS) if (kawengUnit(X - ux, Y - uy)) return C[c];
    return null;
  } },
  // Eight petals, two per quarter, mirrored across the diagonals; green and orange quarters; a 2×2 window in the middle.
  runu: { n: 55, at(dx, dy) {
    const X = -Math.abs(dx * 7.4), Y = -Math.abs(dy * 7.4);
    if (Math.abs(X + 10) <= 7.5 && Math.abs(Y + 10) <= 7.5) return C.G;
    if (runuPetal(X, Y) || runuPetal(Y, X)) return dx * dy > 0 ? C.G : C.O;
    return null;
  } },
  mata: { n: 11, at(dx, dy) {
    const d = Math.abs(dx) + Math.abs(dy);
    return d <= 8 && d % 2 === 0 ? [C.W, C.O, C.L, C.M, C.O][d / 2] : null;
  } },
};

// Su'i: orange dots top and bottom, big yellow and orange diamonds between pairs of small yellow ones.
// 48 × 36 cells (two repeats); each diamond is [cx, cy, half width, half height, colour].
const SUI = [0, 12, 24, 36, 48].flatMap(x => [[x, 10.3, 4, 5.6, C.Y], [x, 25.7, 4, 5.6, C.Y]])
  .concat([6, 30].map(x => [x, 18, 5.4, 8.3, C.Y]), [18, 42].map(x => [x, 18, 5.4, 8.3, C.O]));
function sui(x, y) {
  if ((y === 1 || y === 2 || y === 33 || y === 34) && x % 3 < 2) return C.O;
  const d = SUI.find(([cx, cy, w, h]) => Math.abs(x + 0.5 - cx) / w + Math.abs(y + 0.5 - cy) / h <= 1);
  return d ? d[4] : null;
}

// Paints an nx × ny grid of cells of size g at (ox, oy); runs of one colour in a row become one cell.
function paintGrid(cells, nx, ny, g, ox, oy, at) {
  for (let r = 0; r < ny; r++) {
    let run = null;
    for (let c = 0; c <= nx; c++) {
      const col = c < nx ? at(c, r) : null;
      if (run && run[4] === col) { run[2] += g; continue; }
      if (run) cells.push(run);
      run = col ? [ox + c * g, oy + r * g, g, g, col] : null;
    }
  }
}

// Returns { tw, th, cells: [[x, y, w, h, colour], ...] } in tile units (a 13 × 13 tile, or 17 × 13 framed).
export function tile(kind, frame = false) {
  const cells = [];
  if (kind === 'sui') {
    paintGrid(cells, 48, 36, 0.25, 0, 0, sui);
    return { tw: 12, th: 9, cells };
  }
  if (kind === 'tepi') { // the thin mobile stripe: one su'i line
    cells.push([1, 0, 1, 1, C.Y], [1, 1, 1, 1, C.O]);
    return { tw: 3, th: 2, cells };
  }
  const { n, at } = SHAPES[kind], h = (n - 1) / 2, off = frame ? 3 : 1, tw = 11 + off * 2, th = 13;
  paintGrid(cells, n, n, 11 / n, off, 1, (c, r) => at(c - h, r - h));
  if (frame) for (let y = 0; y < th; y++) {
    const c = y % 2 ? C.Y : C.O;
    cells.push([0, y, 1, 1, c], [tw - 1, y, 1, 1, c]);
  }
  return { tw, th, cells };
}

const r3 = v => Math.round(v * 1000) / 1000;
// Cells overlap their right and bottom neighbours by a hair, so scaled tiles show no seams between rows.
const E = 0.03;
const rects = (cells, s, tint) => cells.map(([x, y, w, h, c]) =>
  `<rect x="${r3(x * s)}" y="${r3(y * s)}" width="${r3((w + E) * s)}" height="${r3((h + E) * s)}" fill="${tint || c}"/>`).join('');

// A tile as a CSS url(). bg 'none' leaves it transparent.
export function tileURL(kind, { s = 4, frame = false, bg = C.K, tint, alpha = 1 } = {}) {
  const t = tile(kind, frame), w = t.tw * s, h = t.th * s;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" shape-rendering="crispEdges">` +
    (bg === 'none' ? '' : `<rect width="${w}" height="${h}" fill="${bg}"/>`) +
    `<g opacity="${alpha}">${rects(t.cells, s, tint)}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

// One motif as inline SVG markup. Each rect carries --r (its row) so CSS can "weave" it in row by row.
export function motifSVG(kind, { frame = false, bg = C.K, label } = {}) {
  const t = tile(kind, frame);
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg viewBox="0 0 ${t.tw} ${t.th}" ${a11y} shape-rendering="crispEdges" class="motif">` +
    (bg === 'none' ? '' : `<rect width="${t.tw}" height="${t.th}" fill="${bg}"/>`) +
    t.cells.map(([x, y, w, h, c]) => `<rect x="${r3(x)}" y="${r3(y)}" width="${r3(w + E)}" height="${r3(h + E)}" fill="${c}" style="--r:${r3(y)}"/>`).join('') + '</svg>';
}

export const STRIPE_KINDS = ['ntala', 'ranggong', 'kaweng', 'runu', 'mata'];

// Publish the tiles as CSS variables. Tiles are 1 unit per cell; CSS background-size scales them (crispEdges keeps the pixels sharp).
const root = document.documentElement.style;
for (const k of STRIPE_KINDS) root.setProperty(`--m-${k}`, tileURL(k, { s: 1, frame: true }));
root.setProperty('--m-sui', tileURL('sui', { s: 1 }));
root.setProperty('--m-sui-sm', tileURL('sui', { s: 1 }));
root.setProperty('--m-tepi', tileURL('tepi', { s: 1 }));

// Songke section texture: tone-on-tone ink in light mode, full colour in dark mode (plan/DEV-PLAN.md §6.6).
const texture = () => root.setProperty('--m-band', document.documentElement.dataset.theme === 'dark'
  ? tileURL('mata', { s: 1, bg: 'none', alpha: 0.09 })
  : tileURL('mata', { s: 1, bg: 'none', alpha: 0.07, tint: C.K }));
texture();
new MutationObserver(texture).observe(document.documentElement, { attributeFilter: ['data-theme'] });
// Church dialog: full-colour motif on songke black in both modes (plan/DEV-PLAN.md §6.5).
root.setProperty('--m-dialog', tileURL('mata', { s: 1, bg: 'none', alpha: 0.08 }));
document.documentElement.classList.add('songke-ready');

// Inline motifs: <span data-motif="ntala" data-label="..."></span>
for (const el of document.querySelectorAll('[data-motif]')) {
  el.innerHTML = motifSVG(el.dataset.motif, { bg: el.dataset.bg || C.K, label: el.dataset.label });
}
