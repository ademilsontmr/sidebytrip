import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { away, fill, highest, more, rowOf, show, val, versus } from '../src/lib/specs.ts';
import { counts, FILTERS, matches } from '../src/lib/find.ts';
import { faq } from '../src/lib/faq.ts';
import { almost, match, wordsOf } from '../src/lib/words.ts';
import { groups, rate } from '../src/lib/months.ts';
import { FLAGS } from '../src/lib/flags.ts';
import { found } from '../src/lib/sizes.ts';
import { opinions } from '../scripts/opinion.mjs';
const read = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url)));
const places = read('places.json'), pairs = read('pairs.json'), about = read('about.json'), by = (id) => { const c = places.find((x) => x.id === id); assert.ok(c, `no place ${id}`); return c; };
const find = (q) => places.map((c) => [match(wordsOf(c), q), c.id]).filter(([r]) => r >= 0).sort((a, b) => a[0] - b[0]).map(([, id]) => id);
const words = (o) => JSON.stringify(o).match(/"(?:[^"\\]|\\.)*"/g).map((x) => JSON.parse(x)), textOf = (o) => words(o).map((x) => fill(x, by, true)).join(' ');

test('the 25 comparisons asked for are all here, in order', () => assert.deepEqual(pairs.map((p) => `${p.a} ${p.b}`), ['paris london', 'new-york chicago', 'tokyo kyoto', 'rome florence', 'bangkok kuala-lumpur', 'dubai abu-dhabi', 'barcelona madrid', 'bali phuket', 'istanbul athens', 'hong-kong singapore', 'cancun punta-cana', 'seoul osaka', 'los-angeles las-vegas', 'amsterdam berlin', 'lisbon porto', 'miami orlando', 'venice milan', 'prague budapest', 'hanoi ho-chi-minh-city', 'sydney melbourne', 'santorini mykonos', 'oahu maui', 'marrakech cairo', 'dublin edinburgh', 'rio-de-janeiro buenos-aires']));
test('units are turned the right way', () => { assert.equal(show({ kind: 'temp' }, 0, false), '32 °F'); assert.equal(show({ kind: 'temp' }, 30), '30 °C'); assert.match(show({ kind: 'dist' }, 100, false), /^62 mi/); });
test('distances follow the Earth', () => { const d = away(by('paris').at, by('london').at); assert.ok(d > 335 && d < 350, d); });
test('the highest number is marked only when it can be known', () => {
  const r = rowOf('rain'), f = (v) => ({ ...by('paris'), climate: { ...by('paris').climate, rain: v == null ? null : Array(12).fill(v) } });
  assert.deepEqual(highest(r, [f(10), f(50)]), [1]); assert.deepEqual(highest(r, [f(50), f(50)]), []); assert.deepEqual(highest(r, [f(null), f(50)]), []);
});
test('passengers counted in two ways are not ranked', () => { const us = by('new-york'), fr = by('paris'); assert.notEqual(us.airport.kind, fr.airport.kind); assert.deepEqual(highest(rowOf('pax'), [us, fr]), []); });
test('the search finds a place as people type it', () => {
  for (const [q, id] of [['paris', 'paris'], ['nyc', 'new-york'], ['newyork', 'new-york'], ['saigon', 'ho-chi-minh-city'], ['cancún', 'cancun'], ['trip to rome', 'rome'], ['honolulu', 'oahu'], ['CDG', 'paris']]) assert.ok(find(q).includes(id), `${q}: ${find(q)}`);
  assert.deepEqual(find('xyzq'), []);
});
test('a typing mistake still finds the place', () => { for (const [q, id] of [['bangcok', 'bangkok'], ['edinburg', 'edinburgh'], ['marakech', 'marrakech'], ['barcelna', 'barcelona'], ['singapor', 'singapore']]) { const near = [...find(q), ...places.filter((c) => almost(wordsOf(c), q)).map((c) => c.id)]; assert.ok(near.includes(id), `${q}: ${near}`); } });
test('filters split the places and count what they leave', () => { for (const f of FILTERS) { const n = counts(places, {}, f); f.options.forEach(([v], i) => assert.equal(matches(places, { [f.key]: v }).length, n[i])); const known = places.filter((c) => f.key === 'region' || val(c, { hotel: 'hotelLow' }[f.key] ?? f.key) != null).length; assert.equal(n.reduce((a, b) => a + b), known, f.key); } });
// The names on the UNESCO list are quoted as they are.
const NAMES = places.flatMap((c) => c.heritage.map((x) => x.name.replace(/[“”"]/g, '').replace(/\s*[–—]\s*/g, ': ')));
const clean = (t, who) => { for (const n of NAMES) t = t.replaceAll(n, ''); assert.deepEqual(opinions(t), [], who); assert.ok(!/undefined|NaN|null|[{}]/.test(t), `${who}: ${t.match(/.{30}(?:undefined|NaN|null|[{}]).{30}/)}`); assert.ok(!/[—–]/.test(t), `${who}: dash`); assert.ok(!/<(?!\/?(?:a|b|em|strong|span)\b)/.test(t), who); };
test('comparisons carry their numbers, no opinion and no dash', () => { for (const p of pairs) { const a = by(p.a), b = by(p.b); clean([versus(a, b), ...faq(a, b).flat(), textOf(p.text)].join(' '), `${p.a} ${p.b}`); assert.ok(faq(a, b).length >= 4, p.a); } });
test('texts about the places too', () => { for (const c of places) clean(textOf(about[c.id]), c.id); });
test('no sentence is used twice', () => { const seen = new Map(); for (const [k, o] of [...pairs.map((p) => [`${p.a}-${p.b}`, p.text]), ...Object.entries(about)]) for (const s of words(o).flatMap((x) => x.split(/(?<=[.!?])\s+/)).filter((x) => x.length > 40)) { assert.ok(!seen.has(s), `${k} and ${seen.get(s)}: ${s}`); seen.set(s, k); } });
test('what one place has more of, the other never has more of', () => { for (const p of pairs) { const x = more(by(p.a), by(p.b)).map((m) => m.r.key), y = more(by(p.b), by(p.a)).map((m) => m.r.key); assert.ok(!x.some((k) => y.includes(k))); } });
test('a raw number in a text is rare, and none is a temperature or a price', () => { for (const [k, o] of [...pairs.map((p) => [`${p.a}-${p.b}`, p.text]), ...Object.entries(about)]) assert.ok(!/\$\d|\d+ ?°|\d+ (?:inches|mm|in a year)/.test(JSON.stringify(o)), `${k}: ${JSON.stringify(o).match(/.{30}(?:\$\d|\d+ ?°|\d+ (?:inches|mm|in a year)).{20}/)}`); });
test('every country has its flag', () => { for (const c of places) assert.ok(existsSync(new URL(`../public/flag/${FLAGS[c.country]}.webp`, import.meta.url)), c.country); });
test('each month has every place once, in its group and with the rate of that month', () => {
  for (let m = 0; m < 12; m++) { const g = groups(places, m), l = Object.values(g).flat(); assert.equal(new Set(l.map((x) => x.c.id)).size, places.length); assert.equal(l.length, places.length); assert.ok(g.mild.every((x) => x.hi >= 20 && x.hi <= 30)); }
  assert.equal(rate(by('edinburgh'), 7), 621); assert.equal(rate(by('edinburgh'), 0), 311); assert.equal(rate(by('santorini'), 0), null); assert.equal(rate(by('miami'), 1), 244);
});

const sights = JSON.parse(readFileSync(new URL('../src/data/sights.json', import.meta.url)));
test('every place has its sights, each with a text, a page and who publishes it', () => { for (const c of places) { const l = sights[c.id]; assert.ok(l?.length >= 4, c.id); for (const x of l) { assert.ok(x.name && x.publisher && /^https:\/\//.test(x.url), `${c.id}: ${x.name}`); assert.ok(x.text.length >= 70 && x.text.length <= 235 && !/[–—]/.test(x.text), `${c.id}: ${x.name}`); assert.deepEqual(opinions(x.text), [], `${c.id}: ${x.name}`); } } });
test('a year is never read as a size', () => { for (const l of Object.values(sights)) for (const x of l) for (const [m] of found(x.text)) assert.ok(!/\b(?:1[0-9]|20)\d\d\b/.test(m), `${x.name}: ${m}`); assert.deepEqual(found('It is 57, 115 and 276 m up.'), [['57, 115 and 276 m', '187, 377 and 906 ft']]); });
