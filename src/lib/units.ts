// The switch between metric units, the default, and US ones. Both are already in the page, and the choice is kept for the next ones.
const root = document.documentElement;
const mark = () => document.querySelectorAll<HTMLButtonElement>('[data-units]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.units === 'us') === root.classList.contains('usa'))));
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-units]'); if (!b) return;
  root.classList.toggle('usa', b.dataset.units === 'us'); mark();
  try { localStorage.setItem('units', b.dataset.units!); } catch {}
});
mark();
