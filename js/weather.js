// Live temperature for the header, from Open-Meteo (free, no key). Runs after the page has loaded;
// if it fails or is slow, the static "Suhu harian 15–20 °C" stays.
const el = document.querySelector('.temp');
const URL_ = 'https://api.open-meteo.com/v1/forecast?latitude=-8.61&longitude=120.46&current=temperature_2m&timezone=Asia%2FMakassar';

addEventListener('load', () => setTimeout(async () => {
  try {
    const r = await fetch(URL_, { signal: AbortSignal.timeout(5000) });
    const t = (await r.json()).current?.temperature_2m;
    if (typeof t !== 'number') return;
    el.textContent = `Ruteng sekarang ${Math.round(t)} °C`;
    el.title = 'Data cuaca: Open-Meteo.com';
  } catch { /* keep the static range */ }
}, 1500));
