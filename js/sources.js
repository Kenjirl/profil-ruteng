// Footer: the source list is a disclosure on phones; on large screens it is always open (css hides its button).
const sources = document.querySelector('.sources');
const wide = matchMedia('(min-width: 900px)');
const sync = () => { if (wide.matches) sources.open = true; };
sync();
wide.addEventListener('change', sync);
