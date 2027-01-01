// The places for the window that picks one (src/lib/pick.ts). It is downloaded only when someone opens it.
import { places, GROUPS, pairs } from '../lib/data.ts';
import { apart, hotel } from '../lib/specs.ts';
import { wordsOf } from '../lib/words.ts';
/** The places of the written comparisons, in their order. */
const known = [...new Set(pairs.flatMap((p) => [p.a, p.b]))], place = (id: string) => known.indexOf(id) + 1 || 999;
/** The places we compare it with in writing, then the ones of its kind with the closest numbers. */
const near = (c: (typeof places)[number]) => [...new Set([...pairs.filter((p) => p.a === c.id || p.b === c.id).map((p) => (p.a === c.id ? p.b : p.a)), ...places.filter((x) => x !== c && x.region === c.region).sort((a, b) => apart(a, c) - apart(b, c)).map((x) => x.id)])].slice(0, 8);
export const GET = () => new Response(JSON.stringify({
  groups: GROUPS, popular: known.slice(0, 12),
  places: [...places].sort((a, b) => place(a.id) - place(b.id)).map((c) => ({ id: c.id, name: c.name, country: c.country, region: c.region, hotel: hotel(c) ?? '', photo: c.photo, words: wordsOf(c), near: near(c) })),
}), { headers: { 'Content-Type': 'application/json' } });
