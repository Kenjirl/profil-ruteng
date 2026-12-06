// Songke cards: tapping a card weaves its motif again; each swatch weaves once when it first comes into view.
const weave = el => { el.classList.remove('weaving'); void el.offsetWidth; el.classList.add('weaving'); };

for (const card of document.querySelectorAll('.motif-card')) {
  card.addEventListener('click', () => weave(card));
}
const io = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) { weave(e.target); io.unobserve(e.target); }
}, { threshold: 0.6 });
document.querySelectorAll('.motif-card').forEach(c => io.observe(c));
