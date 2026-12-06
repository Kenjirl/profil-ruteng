// Caci gear: a hotspot on the photo highlights its numbered item in the list below.
const spots = [...document.querySelectorAll('.spot')];
for (const spot of spots) {
  spot.hidden = false;
  const item = document.getElementById(spot.getAttribute('aria-controls'));
  spot.setAttribute('aria-label', `${spot.textContent}: ${item.querySelector('b').textContent}`);
  spot.setAttribute('aria-expanded', 'false');
  spot.addEventListener('click', () => {
    const open = spot.getAttribute('aria-expanded') !== 'true';
    for (const s of spots) {
      s.setAttribute('aria-expanded', String(open && s === spot));
      document.getElementById(s.getAttribute('aria-controls')).classList.toggle('is-active', open && s === spot);
    }
    if (open) item.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
}
