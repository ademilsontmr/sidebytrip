// The search for a place, shared by the list of all places and by the window that picks one. "newyork", "New York" and "nyc" all find it.
import type { Place } from './specs.ts';
export const plain = (t: string) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '').trim();
/** What can be typed to find a place: its name, other names, airport codes and its country. */
export const wordsOf = (c: Pick<Place, 'name' | 'country' | 'region' | 'words'>) => { const one = plain(c.name).replace(/ /g, ''); return plain(`${one} ${c.name.split(' ').at(-1)} ${c.name} ${c.words} ${c.country} ${c.region}`).replace(/\s+/g, ' '); };
/** How well a place matches: 0 is best, -1 is no match. One or two letters must start a word, or "ro" would find every place with those letters inside. */
export function match(words: string, q: string): number {
  const t = plain(q), n = rank(words, t);
  if (n >= 0) return n;
  // "trip to Paris" and "the city of Rome" find the place.
  const short = t.replace(/\b(a|the|of|to|in|trip|city|island|islands|beach|beaches)\b/g, ' ').replace(/\s+/g, ' ').trim();
  return short && short !== t ? rank(words, short) : -1;
}
function rank(words: string, t: string): number {
  if (!t) return 0;
  const one = t.replace(/ /g, ''), [model, full, ...rest] = words.split(' '), all = ` ${words}`;
  if (model === one || full === one) return 0;
  if (model.startsWith(one) || full.startsWith(one)) return 1;
  if (t.split(/\s+/).every((w) => all.includes(` ${w}`))) return 2;
  // Letters that only meet across two words do not count: they are not a word of the place.
  const part = rest.join(' ');
  return (one.length > 2 && rest.some((_, i) => rest.slice(i).join('').startsWith(one))) || t.split(/\s+/).every((w) => (w.length > 2 ? part.includes(w) : all.includes(` ${w}`))) ? 3 : -1;
}
/** For when nothing matches: "bangcok" and "edinburg" are one letter away from a place. Only from five letters on. */
export function almost(words: string, q: string): boolean {
  const stem = (w: string) => w.replace(/ies$|y$/, 'ie').replace(/s$/, ''), list = words.split(' ').map(stem), typed = plain(q).split(/\s+/).map(stem);
  return typed.some((w) => w.length > 4) && typed.every((w) => list.some((x) => x === w || (w.length > 4 && x[0] === w[0] && [-1, 0, 1].some((d) => steps(w, x.slice(0, w.length + d)) < (w.length > 8 ? 3 : 2)))));
}
/** How many letters to change, add, take out or swap to turn one word into the other. */
function steps(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); d[0] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + +(a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
