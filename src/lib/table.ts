/** Keeps the place names in view while a long specs table scrolls, and follows it sideways. */
export function follow(box: HTMLElement) {
  const bar = box.querySelector<HTMLElement>('.names')!, scroll = box.querySelector<HTMLElement>('.scroll')!;
  const place = () => {
    const head = scroll.querySelector('thead')?.getBoundingClientRect();
    bar.classList.toggle('on', !!head && head.height > 0 && head.bottom < 100 && scroll.getBoundingClientRect().bottom > 220);
  };
  scroll.addEventListener('scroll', () => bar.style.setProperty('--x', `${scroll.scrollLeft}px`), { passive: true });
  addEventListener('scroll', place, { passive: true }); addEventListener('resize', place); place();
}
