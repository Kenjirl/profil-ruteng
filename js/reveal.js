// Scroll reveals: things slide up and fade in as they enter the screen; lists stagger.
// Content is visible by default; html.reveal hides it only once this script runs, and never under reduced motion.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const targets = document.querySelectorAll(
    'main .intro, main figure:not(.hero-photo), .facts > div, .nearby > li, .food > li, .motifs > li, .gear > li, .people, .rules-split, .loom, .site-footer section');
  const io = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  for (const el of targets) {
    if (el.parentElement.matches('ul, ol, dl')) el.style.setProperty('--k', [...el.parentElement.children].indexOf(el));
    io.observe(el);
  }
  document.documentElement.classList.add('reveal');
}
