// Peta: one zoomable map. Zoomed out it shows the region around Ruteng (img/map/region-*); zooming in fades in the
// detailed town map (img/map/ruteng-*), which sits on its own spot in the region. Pins come from data/places.json and
// are placed by projecting lat/lon (Web Mercator) into the region's bounds.
import { motifSVG } from './songke.js';

const section = document.querySelector('#peta');
const figure = section.querySelector('.map');
const art = figure.querySelector('.map-art');
const world = art.querySelector('.map-world');
const town = art.querySelector('.map-town');
const pinsEl = art.querySelector('.map-pins');
const card = figure.querySelector('.map-card');
const zoomBar = art.querySelector('.map-zoom');
const hint = art.querySelector('.map-hint');
const filters = section.querySelector('.map-filters');
const MOTIF = { gereja: 'ntala', kuliner: 'runu', alam: 'ranggong', budaya: 'mata', kota: 'kaweng' };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const merc = lat => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
// lat/lon → 0..1 inside the bounds b.
export function project({ lat, lon }, b) {
  return {
    x: (lon - b.west) / (b.east - b.west),
    y: (merc(b.north) - merc(lat)) / (merc(b.north) - merc(b.south)),
  };
}
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// ---------- view ----------
// Two maps, one at a time, like switching maps:
//   "region": the whole area around Ruteng, zoom 1..KREGION.
//   "town":   the detailed town map. It always fills the frame and cannot be panned past its edges.
// Zooming past the end of one map switches to the other.
// The world (the 4:3 region) covers the frame at k = 1. On a 4:3 frame it fits exactly (sx = sy = 1); on the
// square phone frame it is wider than the frame (sx > 1), so it can be panned sideways even zoomed out.
// k = zoom; (x, y) = where the world's top-left corner sits, as a fraction of the frame (0 or negative).
// A world point u (0..1) shows at x + k·sx·u.
const KREGION = 2.5, KMAX = 10, WHOLE = { x: 0, y: 0, w: 1, h: 1 };
let view = { k: 1, x: 0, y: 0 }, size = { sx: 1, sy: 1 }, mode = 'region', townBox = WHOLE, switchedAt = 0;

// The zoom at which world box b just covers the frame.
const cover = (b, s = size) => Math.max(1 / (b.w * s.sx), 1 / (b.h * s.sy));
export function fit(v, m = mode, s = size, tb = townBox) {
  const b = m === 'town' ? tb : WHOLE;
  const k = clamp(v.k, cover(b, s), m === 'town' ? KMAX : KREGION);
  return {
    k,
    x: clamp(v.x, 1 - k * s.sx * (b.x + b.w), -k * s.sx * b.x),
    y: clamp(v.y, 1 - k * s.sy * (b.y + b.h), -k * s.sy * b.y),
  };
}
// Self-check: the region cannot be zoomed out past the frame or in past KREGION; the town view stays inside the town.
{
  const one = { sx: 1, sy: 1 }, tb = { x: 0.4, y: 0.3, w: 0.2, h: 0.2 };
  const a = fit({ k: 0.5, x: 0.3, y: -2 }, 'region', one), b = fit({ k: 4, x: -5, y: 0.2 }, 'region', one);
  const c = fit({ k: 1, x: -1, y: -1 }, 'region', { sx: 4 / 3, sy: 1 }), t = fit({ k: 1, x: 0, y: 0 }, 'town', one, tb);
  console.assert(a.k === 1 && a.x === 0 && a.y === 0 && b.k === KREGION && b.x === 1 - KREGION && b.y === 0 &&
    Math.abs(c.x + 1 / 3) < 1e-9 && t.k === 5 && Math.abs(t.x + 2) < 1e-9 && Math.abs(t.y + 1.5) < 1e-9, 'map fit');
}
const onScreen = pin => ({ x: view.x + view.k * size.sx * pin.dataset.x, y: view.y + view.k * size.sy * pin.dataset.y });

function measure() {
  const w = art.clientWidth, h = art.clientHeight, ww = Math.max(w, (h * 4) / 3);
  size = { sx: ww / w, sy: (ww * 3) / 4 / h };
}

function apply(v, animate = false) {
  view = fit(v);
  const { k, x, y } = view, town = mode === 'town';
  art.classList.toggle('is-animating', animate && !calm());
  // Size the world by layout, not transform: scale() made Safari draw the masks at 1x and blow them up (blurry map).
  Object.assign(world.style, { left: `${x * 100}%`, top: `${y * 100}%`, width: `${k * size.sx * 100}%`, height: `${k * size.sy * 100}%` });
  if (town || k > 1.6) art.classList.add('town-ready'); // fetch the town images just before they are needed
  art.classList.toggle('is-town', town);
  art.classList.toggle('is-zoomed', town || k > 1);
  zoomBar.querySelector('[data-zoom="in"]').disabled = town && k >= KMAX;
  zoomBar.querySelector('[data-zoom="out"]').disabled = zoomBar.querySelector('[data-zoom="all"]').disabled = !town && k <= 1;
  if (openPin) placeCard();
}
const setMode = m => {
  if (mode === m) return;
  mode = m;
  switchedAt = performance.now();
  gestureDead = pointers.size > 0; // a pinch that switched maps stops until the fingers lift
};
// Centre a world rectangle (fractions) and zoom so it fills the frame.
const zoomTo = (r, animate = true) => {
  const k = cover(r);
  apply({ k, x: 0.5 - k * size.sx * (r.x + r.w / 2), y: 0.5 - k * size.sy * (r.y + r.h / 2) }, animate);
};
const showTown = () => { setMode('town'); zoomTo(townBox); };
const showRegion = () => { setMode('region'); apply({ k: 1, x: (1 - size.sx) / 2, y: 0 }, true); };
const centreOn = (pin, k, animate = true) =>
  apply({ k, x: 0.5 - k * size.sx * pin.dataset.x, y: 0.5 - k * size.sy * pin.dataset.y }, animate);

// Zoom to k around a point (px, py) of the frame, as fractions. Past the end of a map, switch maps:
// a step (button, double-click) switches as soon as it crosses the end; a wheel first stops at the end.
function zoomAt(k, px, py, animate = false, step = false) {
  const lo = cover(townBox), atEnd = (now, edge) => step || Math.abs(now - edge) < 1e-6;
  if (mode === 'region' && k > KREGION && atEnd(view.k, KREGION)) return showTown();
  if (mode === 'town' && k < lo && atEnd(view.k, lo)) return showRegion();
  apply({ k, x: px - (k * (px - view.x)) / view.k, y: py - (k * (py - view.y)) / view.k }, animate);
}

world.addEventListener('transitionend', e => { if (e.target === world) art.classList.remove('is-animating'); });

zoomBar.addEventListener('click', e => {
  const z = e.target.closest('[data-zoom]')?.dataset.zoom;
  if (z === 'in') zoomAt(view.k * 2, 0.5, 0.5, true, true);
  if (z === 'out') zoomAt(view.k / 2, 0.5, 0.5, true, true);
  if (z === 'all') showRegion();
});

// Wheel: zoom only with Ctrl/⌘ (a trackpad pinch sends ctrlKey), so the page still scrolls past the map.
let hintTimer, wheelPush = 0;
art.addEventListener('wheel', e => {
  if (!(e.ctrlKey || e.metaKey)) {
    hint.hidden = false;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => (hint.hidden = true), 1400);
    return;
  }
  e.preventDefault();
  hint.hidden = true;
  if (performance.now() - switchedAt < 700) return; // let a map switch finish before the next wheel step
  // A mouse-wheel notch is ~100, a pinch step a few units: cap each step.
  const dy = clamp(e.deltaY, -50, 50);
  // At the end of a map, keep pushing a little (a few notches, or a longer pinch) to switch maps.
  const pushing = (mode === 'region' && dy < 0 && view.k >= KREGION - 1e-6) || (mode === 'town' && dy > 0 && view.k <= cover(townBox) + 1e-6);
  wheelPush = pushing ? wheelPush + Math.abs(dy) : 0;
  if (pushing && wheelPush < 150) return;
  wheelPush = 0;
  const r = art.getBoundingClientRect();
  zoomAt(view.k * Math.exp(-dy * 0.01), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
}, { passive: false });

art.addEventListener('dblclick', e => {
  if (e.target.closest('.pin, .map-zoom')) return;
  const r = art.getBoundingClientRect();
  zoomAt(view.k * 2, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, true, true);
});

// Drag to pan, two fingers to pinch. A drag that moved is not a click on a pin.
const pointers = new Map();
let gesture = null, moved = false, gestureDead = false;
const frac = (p, r) => ({ x: (p.x - r.left) / r.width, y: (p.y - r.top) / r.height });
function startGesture() {
  const r = art.getBoundingClientRect(), ps = [...pointers.values()].map(p => frac(p, r));
  const mid = ps.length > 1 ? { x: (ps[0].x + ps[1].x) / 2, y: (ps[0].y + ps[1].y) / 2 } : ps[0];
  const dist = ps.length > 1 ? Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) : 0;
  gesture = { mid, dist, start: { ...view } };
}
art.addEventListener('pointerdown', e => {
  if (e.button !== 0 || e.target.closest('.map-zoom')) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) moved = gestureDead = false;
  startGesture();
});
art.addEventListener('pointermove', e => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (gestureDead) return;
  const r = art.getBoundingClientRect(), ps = [...pointers.values()].map(p => frac(p, r));
  const mid = ps.length > 1 ? { x: (ps[0].x + ps[1].x) / 2, y: (ps[0].y + ps[1].y) / 2 } : ps[0];
  const { start } = gesture;
  const k = ps.length > 1 && gesture.dist ? start.k * (Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) / gesture.dist) : start.k;
  if (!moved && Math.hypot((mid.x - gesture.mid.x) * r.width, (mid.y - gesture.mid.y) * r.height) < 5 && k === start.k) return;
  if (!moved) { moved = true; art.setPointerCapture(e.pointerId); art.classList.add('is-dragging'); }
  // Pinching well past the end of a map switches maps.
  if (mode === 'region' && k > KREGION * 1.2) return showTown();
  if (mode === 'town' && k < cover(townBox) * 0.8) return showRegion();
  // Keep the world point that was under the gesture's start midpoint under the current midpoint.
  const ux = (gesture.mid.x - start.x) / start.k, uy = (gesture.mid.y - start.y) / start.k;
  apply({ k, x: mid.x - k * ux, y: mid.y - k * uy });
});
const endPointer = e => {
  if (!pointers.delete(e.pointerId)) return;
  if (pointers.size) startGesture();
  else art.classList.remove('is-dragging');
};
art.addEventListener('pointerup', endPointer);
art.addEventListener('pointercancel', endPointer);
art.addEventListener('click', e => { if (moved && e.target.closest('.pin')) { e.stopPropagation(); e.preventDefault(); } }, true);

// Keyboard: a pin that gets focus is brought into view (a nearby place switches back to the region map).
pinsEl.addEventListener('focusin', e => {
  const pin = e.target.closest('.pin');
  if (!pin) return;
  if (mode === 'town' && pin.dataset.level === 'region') return showRegion();
  const p = onScreen(pin);
  if (p.x < 0.05 || p.x > 0.95 || p.y < 0.05 || p.y > 0.95) centreOn(pin, view.k);
});

// ---------- pins and card ----------
let places = [], categories = {}, openPin = null;
const POP = [{ opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1 }]; // grows out of its pin (css transform-origin)

// The card sits next to its pin (in the figure, so it may overhang the map). It hides while its pin is panned away.
function placeCard() {
  const p = onScreen(openPin);
  card.classList.toggle('left', p.x > 0.55);
  card.classList.toggle('up', p.y > 0.55);
  card.classList.toggle('is-off', p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1);
  card.style.setProperty('--x', `${art.offsetLeft + p.x * art.clientWidth}px`);
  card.style.setProperty('--y', `${art.offsetTop + p.y * art.clientHeight}px`);
}
function showCard(p, pin) {
  openPin?.setAttribute('aria-expanded', 'false');
  openPin = pin;
  pin.setAttribute('aria-expanded', 'true');
  const img = card.querySelector('img');
  img.hidden = !p.img;
  if (p.img) { img.src = p.img; img.alt = p.name; }
  card.querySelector('.map-card-cat').textContent = categories[p.cat];
  card.querySelector('.map-card-name').textContent = p.name;
  card.querySelector('.map-card-text').textContent = p.text;
  const churchBtn = card.querySelector('.map-card-church');
  churchBtn.hidden = !p.church;
  churchBtn.onclick = () => document.dispatchEvent(new CustomEvent('open-church', { detail: p.id }));
  placeCard();
  card.hidden = false;
  if (!calm()) card.animate(POP, { duration: 240, easing: 'cubic-bezier(.2, .8, .2, 1)' });
}
function hideCard() {
  if (calm()) card.hidden = true;
  else card.animate(POP, { duration: 160, easing: 'ease-in', direction: 'reverse' }).finished.then(() => { if (!openPin) card.hidden = true; });
  openPin?.setAttribute('aria-expanded', 'false');
  openPin?.focus({ preventScroll: true });
  openPin = null;
}
card.querySelector('.map-card-close').addEventListener('click', hideCard);
figure.addEventListener('keydown', e => { if (e.key === 'Escape' && !card.hidden) hideCard(); });

function setFilter(cat, on) {
  for (const pin of pinsEl.children) if (pin.dataset.cat === cat) pin.hidden = !on;
  if (openPin?.hidden) hideCard();
}

function makePin({ id, cat, level, name, motif, x, y }) {
  const pin = document.createElement('button');
  pin.type = 'button';
  pin.className = 'pin';
  Object.assign(pin.dataset, { id, level, x: x.toFixed(4), y: y.toFixed(4) });
  if (cat) pin.dataset.cat = cat;
  pin.style.setProperty('--x', `${x * 100}%`);
  pin.style.setProperty('--y', `${y * 100}%`);
  pin.setAttribute('aria-label', name);
  pin.innerHTML = `<span class="pin-mark">${motifSVG(motif)}</span><span class="pin-label">${name}</span>`;
  return pin;
}

async function init() {
  const [data, region, townB] = await Promise.all(['data/places.json', 'img/map/region-bounds.json', 'img/map/ruteng-bounds.json']
    .map(u => fetch(u).then(r => r.json())));
  places = data.places;
  categories = data.categories;

  // Where the town map sits inside the region.
  const nw = project({ lat: townB.north, lon: townB.west }, region), se = project({ lat: townB.south, lon: townB.east }, region);
  townBox = { x: nw.x, y: nw.y, w: se.x - nw.x, h: se.y - nw.y };
  Object.assign(town.style, { left: `${nw.x * 100}%`, top: `${nw.y * 100}%`, width: `${townBox.w * 100}%`, height: `${townBox.h * 100}%` });

  // The "Ruteng" pin stands for the whole town while zoomed out; it zooms in.
  const hub = makePin({ id: 'ruteng', level: 'hub', name: 'Kota Ruteng', motif: 'sui', x: townBox.x + townBox.w / 2, y: townBox.y + townBox.h / 2 });
  hub.classList.add('pin-hub');
  hub.setAttribute('aria-label', 'Kota Ruteng: perbesar ke kota');
  hub.addEventListener('click', showTown);
  pinsEl.append(hub);

  for (const p of places) {
    const { x, y } = project(p, region);
    if (x < 0 || x > 1 || y < 0 || y > 1) continue; // outside the drawn area
    const pin = makePin({ id: p.id, cat: p.cat, level: p.level || 'town', name: p.name, motif: MOTIF[p.cat], x, y });
    pin.setAttribute('aria-expanded', 'false');
    pin.addEventListener('click', () => (openPin === pin ? hideCard() : showCard(p, pin)));
    pinsEl.append(pin);
  }
  filters.innerHTML = Object.entries(categories).map(([k, label]) =>
    `<button type="button" class="chip" aria-pressed="true" data-cat="${k}"><span class="chip-mark">${motifSVG(MOTIF[k])}</span>${label}</button>`).join('');
  filters.hidden = false;
  filters.addEventListener('click', e => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    const on = chip.getAttribute('aria-pressed') !== 'true';
    chip.setAttribute('aria-pressed', String(on));
    setFilter(chip.dataset.cat, on);
  });
  zoomBar.hidden = false;
  measure();
  apply({ k: 1, x: (1 - size.sx) / 2, y: 0 });
  new ResizeObserver(() => { measure(); apply(view); }).observe(art);
}

let ready;
const start = () => (ready ??= init());

// "Lihat di peta" from the church dialog: zoom to that place and open its card.
document.addEventListener('show-place', async e => {
  await start();
  const pin = pinsEl.querySelector(`[data-id="${e.detail}"]`);
  if (!pin) return;
  pin.hidden = false;
  filters.querySelector(`[data-cat="${pin.dataset.cat}"]`)?.setAttribute('aria-pressed', 'true');
  if (pin.dataset.level === 'town') {
    const k = mode === 'town' ? view.k : cover(townBox);
    setMode('town');
    centreOn(pin, k);
  } else if (mode === 'town') showRegion();
  showCard(places.find(p => p.id === e.detail), pin);
  pin.focus({ preventScroll: true });
});

new IntersectionObserver(([e], io) => {
  if (e.isIntersecting) { io.disconnect(); start(); }
}, { rootMargin: '400px' }).observe(section);
