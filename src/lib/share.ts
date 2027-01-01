/** Points a row of share buttons at one address. The comparator calls it each time the places change. */
export function aim(box: HTMLElement, url: string, title: string) {
  box.dataset.url = url; box.dataset.title = title;
  const u = encodeURIComponent(url), t = encodeURIComponent(title);
  const to: Record<string, string> = { whatsapp: `https://wa.me/?text=${t}%20${u}`, telegram: `https://t.me/share/url?url=${u}&text=${t}`, facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`, x: `https://x.com/intent/post?url=${u}&text=${t}`, email: `mailto:?subject=${t}&body=${u}` };
  box.querySelectorAll<HTMLAnchorElement>('a[data-to]').forEach((a) => { a.href = to[a.dataset.to!]; });
}
