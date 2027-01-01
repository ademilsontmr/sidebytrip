// The data must be whole, within what is possible on Earth, and every number must name its source.
import { existsSync, readFileSync } from 'node:fs';
const read = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url))), places = read('places.json'), pairs = read('pairs.json'), about = read('about.json'), ids = new Set(places.map((c) => c.id)), bad = [];
const month = (c, k, lo, hi, gaps = 0) => { const v = c.climate[k]; if (!v) return; if (v.length !== 12 || v.filter((x) => x == null).length > gaps || v.some((x) => x != null && !(x >= lo && x <= hi))) bad.push(`${c.id}: ${k} has a wrong month`); };
const sourced = (c, k, o, when) => { if (o && !(o.src && /^https:\/\//.test(o.url ?? '') && o[when])) bad.push(`${c.id}: ${k} without source, address or date`); };
if (ids.size !== places.length) bad.push('a place is repeated');
for (const c of places) {
  for (const k of ['name', 'country', 'region', 'at', 'tz', 'currency', 'code', 'language', 'plugs', 'volts', 'side']) if (c[k] == null || c[k] === '') bad.push(`${c.id}: no ${k}`);
  // The State Department gives no advice about the US itself.
  if (c.country !== 'United States' && !c.advisory) bad.push(`${c.id}: no advisory`);
  sourced(c, 'climate', c.climate, 'period'); sourced(c, 'cost', c.cost, 'since'); sourced(c, 'airport', c.airport.pax ? c.airport : null, 'period'); sourced(c, 'people', c.people, 'year');
  month(c, 'hi', -10, 45, 1); month(c, 'lo', -15, 35); month(c, 'rain', 0, 700); month(c, 'days', 0, 31);
  c.climate.hi.forEach((h, i) => { if (h != null && h <= c.climate.lo[i]) bad.push(`${c.id}: month ${i + 1} has a high under its low`); });
  if (c.cost) {
    // The seasons must cover each day of the year once.
    const day = (d) => { const [m, n] = d.split('/').map(Number); return (Date.UTC(2027, m - 1, n) - Date.UTC(2027, 0, 1)) / 864e5; }, seen = Array(365).fill(0);
    for (const [from, to, usd] of c.cost.seasons) { if (!(usd > 50 && usd < 1500)) bad.push(`${c.id}: hotel ${usd}`); for (let d = day(from); ; d = (d + 1) % 365) { seen[d]++; if (d === day(to)) break; } }
    if (seen.some((n) => n !== 1)) bad.push(`${c.id}: the hotel seasons do not cover the year once`);
  }
  for (const x of c.heritage) if (!x.id || !x.name || !(x.year >= 1978)) bad.push(`${c.id}: a World Heritage site is not whole`);
  if (!(c.airport.km > 0 && c.airport.km < 90)) bad.push(`${c.id}: airport ${c.airport.km} km away`);
  if (c.photo !== `/place/${c.id}.svg` || !existsSync(new URL(`../public${c.photo}`, import.meta.url))) bad.push(`${c.id}: no drawing (node scripts/make-place-art.mjs)`);
  if (!about[c.id]) bad.push(`${c.id}: no text`);
}
const seen = new Set();
for (const p of pairs) { for (const k of ['a', 'b']) if (!ids.has(p[k])) bad.push(`pair: unknown ${p[k]}`); const key = [p.a, p.b].sort().join(); if (seen.has(key)) bad.push(`pair repeated: ${key}`); seen.add(key); if (!p.text?.length) bad.push(`${key}: no text`); }
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`data ok: ${places.length} places, ${pairs.length} comparisons`);
