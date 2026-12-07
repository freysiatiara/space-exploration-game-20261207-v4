// Local save: best data only, guarded — never blocks play.
export function loadBest() {
  try { return Number(localStorage.getItem('echoes-void-best') || 0) || 0; } catch (e) { return 0; }
}
export function saveBest(data) {
  try {
    const prev = loadBest();
    if (data > prev) localStorage.setItem('echoes-void-best', String(data));
  } catch (e) { /* storage unavailable: ignore */ }
}
