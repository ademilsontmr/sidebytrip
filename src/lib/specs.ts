// One definition of every row, shared by the static pages, the interactive tool and the tests.
import { landHtml } from './flags.ts';
import { ART, TINTS } from './tints.ts';
type Twelve = (number | null)[];
export interface Place {
  id: string; name: string; country: string; region: string; at: [number, number]; words: string; /** Our drawing, from scripts/make-place-art.mjs. */ photo: string;
  /** Averages by month, in °C and mm. `wet` is the rain in mm that makes a day count as wet. */
  climate: { hi: Twelve; lo: Twelve; rain: Twelve | null; days: Twelve | null; period: string; wet: number | null; station: string; src: string; url: string };
  /** The most the US government pays its travelers, in dollars. Seasons: first day, last day, hotel night. */
  cost: { seasons: [string, string, number][]; meals: number; mealsHigh: number; since: string; src: string; url: string } | null;
  airport: { code: string; name: string; pax: number | null; kind: 'passengers' | 'boardings'; period: string; src: string | null; url: string | null; km: number };
  people: { v: number; what: string; year: number; src: string; url: string } | null;
  heritage: { id: number; name: string; year: number }[];
  sun: { longest: number; shortest: number }; tz: string; currency: string; code: string; language: string; plugs: string; volts: number; side: string;
  advisory: { level: number; text: string; date: string; url: string } | null;
}
type Kind = 'usd' | 'temp' | 'rain' | 'dist' | 'count' | 'big' | 'hours' | 'text';
export interface Row { key: string; label: string; short?: string; kind: Kind; get: (c: Place) => number | string | null; /** Two numbers are only set against each other when this is the same. */ like?: (c: Place) => string; /** Words after the number, such as the month. */ after?: (c: Place) => string; none?: string; }
export const GROUPS = ['Europe', 'Asia', 'United States', 'Latin America', 'Middle East and Africa', 'Oceania'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const name = (c: Pick<Place, 'name'>) => c.name;
/** "Paris, France", and only "Singapore" for a place that is its own country. */
export const full = (c: Pick<Place, 'name' | 'country'>) => (c.name === c.country ? c.name : `${c.name}, ${c.country}`);

const known = (l: Twelve) => l.filter((x) => x != null) as number[];
export const maxAt = (l: Twelve) => l.indexOf(Math.max(...known(l))), minAt = (l: Twelve) => l.indexOf(Math.min(...known(l)));
const sum = (l: Twelve | null) => (l && l.every((x) => x != null) ? (l as number[]).reduce((a, b) => a + b, 0) : null);
const night = (c: Place) => c.cost?.seasons.map((s) => s[2]);
/** Kilometers between two points, along the surface of the Earth. */
export const away = (a: [number, number], b: [number, number]) => { const r = Math.PI / 180, h = Math.sin(((b[0] - a[0]) * r) / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2; return 6371.0088 * 2 * Math.asin(Math.sqrt(h)); };
const NYC: [number, number] = [40.758, -73.9855];
const offset = (tz: string, d: Date) => { const m = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' }).formatToParts(d).find((x) => x.type === 'timeZoneName')!.value.match(/([+-])(\d+):?(\d*)/); return m ? (m[1] === '-' ? -1 : 1) * (+m[2] + +(m[3] || 0) / 60) : 0; };
/** Hours ahead of another time zone, in January and in July. */
export const ahead = (tz: string, from = 'America/New_York') => [1, 7].map((m) => { const d = new Date(Date.UTC(2027, m - 1, 15, 12)); return offset(tz, d) - offset(from, d); }) as [number, number];
const hours = (n: number) => `${Math.abs(n)} ${Math.abs(n) === 1 ? 'hour' : 'hours'}`, side = (n: number) => (n > 0 ? `${hours(n)} ahead` : n < 0 ? `${hours(n)} behind` : 'Same time');
export const clock = (c: Place, from?: string) => { const [w, s] = ahead(c.tz, from); return w === s ? side(w) : `${side(w)} in January, ${Math.sign(w) === Math.sign(s) ? Math.abs(s) : side(s).toLowerCase()} in July`; };

const byWeather = (c: Place) => c.climate.period;
export const SECTIONS: { id: string; title: string; about: string; rows: Row[] }[] = [
  { id: 'costs', title: 'Costs', about: 'The most the US government pays its own travelers.', rows: [
    { key: 'hotelLow', label: 'Hotel allowance a night, lowest season', short: 'Hotel, low season', kind: 'usd', get: (c) => (c.cost ? Math.min(...night(c)!) : null), none: 'No rate of its own' },
    { key: 'hotelHigh', label: 'Hotel allowance a night, highest season', short: 'Hotel, high season', kind: 'usd', get: (c) => (c.cost ? Math.max(...night(c)!) : null), none: 'No rate of its own' },
    { key: 'meals', label: 'Meal allowance a day', short: 'Meals', kind: 'usd', get: (c) => c.cost?.meals ?? null, none: 'No rate of its own' },
  ] },
  { id: 'weather', title: 'Weather', about: 'Averages over 30 years or more.', rows: [
    { key: 'hot', label: 'Average high, warmest month', short: 'Warmest month', kind: 'temp', get: (c) => Math.max(...known(c.climate.hi)), like: byWeather, after: (c) => MONTHS[maxAt(c.climate.hi)] },
    { key: 'cold', label: 'Average low, coldest month', short: 'Coldest month', kind: 'temp', get: (c) => Math.min(...known(c.climate.lo)), like: byWeather, after: (c) => MONTHS[minAt(c.climate.lo)] },
    { key: 'mild', label: 'Months with average highs of 20 to 30 °C (68 to 86 °F)', short: 'Months at 20 to 30 °C (68 to 86 °F)', kind: 'count', get: (c) => (c.climate.hi.some((x) => x == null) ? null : known(c.climate.hi).filter((x) => x >= 20 && x <= 30).length), like: byWeather, none: 'One month is missing' },
    { key: 'rain', label: 'Rain and snow in a year', short: 'Rain a year', kind: 'rain', get: (c) => sum(c.climate.rain), like: byWeather, none: 'No record' },
    { key: 'wettest', label: 'Wettest month', kind: 'rain', get: (c) => (c.climate.rain ? Math.max(...known(c.climate.rain)) : null), like: byWeather, after: (c) => MONTHS[maxAt(c.climate.rain!)], none: 'No record' },
    { key: 'driest', label: 'Driest month', kind: 'rain', get: (c) => (c.climate.rain ? Math.min(...known(c.climate.rain)) : null), like: byWeather, after: (c) => MONTHS[minAt(c.climate.rain!)], none: 'No record' },
    { key: 'wet', label: 'Wet days in a year', short: 'Wet days', kind: 'count', get: (c) => { const n = sum(c.climate.days); return n == null ? null : Math.round(n); }, like: (c) => `${c.climate.period} ${c.climate.wet}`, none: 'No record' },
    { key: 'longest', label: 'Longest day of the year', short: 'Longest day', kind: 'hours', get: (c) => c.sun.longest },
    { key: 'shortest', label: 'Shortest day of the year', short: 'Shortest day', kind: 'hours', get: (c) => c.sun.shortest },
  ] },
  { id: 'getting-there', title: 'Getting there', about: '', rows: [
    { key: 'airport', label: 'Main airport', kind: 'text', get: (c) => `${c.airport.name} (${c.airport.code})` },
    { key: 'pax', label: 'Airport passengers in a year', short: 'Airport passengers', kind: 'big', get: (c) => c.airport.pax, like: (c) => c.airport.kind + c.airport.period, after: (c) => (c.airport.kind === 'boardings' ? 'boardings only' : ''), none: 'No full figure found' },
    { key: 'airkm', label: 'Airport to the center, straight line', short: 'Airport to center', kind: 'dist', get: (c) => c.airport.km },
    { key: 'ny', label: 'Distance from New York', kind: 'dist', get: (c) => (c.id === 'new-york' ? null : away(c.at, NYC)), none: 'You are there' },
    { key: 'clock', label: 'Clock against New York', short: 'Clock', kind: 'text', get: (c) => clock(c) },
  ] },
  { id: 'place', title: 'The place', about: '', rows: [
    { key: 'people', label: 'People', kind: 'big', get: (c) => c.people?.v ?? null, like: (c) => c.people!.src, after: (c) => `${c.people!.what.toLowerCase()}, ${c.people!.year}`, none: 'Not counted apart' },
    { key: 'sites', label: 'World Heritage sites within 25 km (15 miles)', short: 'World Heritage sites', kind: 'count', get: (c) => c.heritage.length },
    { key: 'country', label: 'Country or territory', kind: 'text', get: (c) => c.country },
    { key: 'language', label: 'Official or main language', short: 'Language', kind: 'text', get: (c) => c.language },
    { key: 'currency', label: 'Currency', kind: 'text', get: (c) => `${c.currency} (${c.code})` },
    { key: 'plugs', label: 'Plug types and voltage', short: 'Plugs', kind: 'text', get: (c) => `${c.plugs}, ${c.volts} V` },
    { key: 'side', label: 'Cars drive on the', kind: 'text', get: (c) => c.side[0].toUpperCase() + c.side.slice(1) },
    { key: 'advisory', label: 'US travel advisory', kind: 'text', get: (c) => (c.advisory ? `Level ${c.advisory.level}: ${c.advisory.text.toLowerCase()}` : null), none: 'None, it is in the US' },
  ] },
];
export const ROWS = SECTIONS.flatMap((s) => s.rows);
export const rowOf = (key: string) => ROWS.find((r) => r.key === key)!;
export const val = (c: Place, key: string) => rowOf(key).get(c);
const fix = (v: number, d: number) => v.toLocaleString('en-US', { maximumFractionDigits: d });
/** A number as the page writes it, in metric units, or in US ones when asked. */
export function show(r: Pick<Row, 'kind'>, v: number | string, metric = true): string {
  if (typeof v === 'string') return v;
  switch (r.kind) {
    case 'usd': return `$${fix(v, 0)}`;
    case 'temp': return metric ? `${fix(Math.round(v), 0)} °C` : `${Math.round(v * 1.8 + 32)} °F`;
    case 'rain': return metric ? `${fix(v, 0)} mm` : v < 0.13 ? '0 in' : v < 1.27 ? 'Under 0.1 in' : `${fix(v / 25.4, 1)} in`;
    case 'dist': { const d = metric ? v : v / 1.609344; return `${fix(d, d < 10 ? 1 : 0)} ${metric ? 'km' : 'mi'}`; }
    case 'big': return v >= 1e6 ? `${(v / 1e6).toFixed(v >= 1e7 ? 1 : 2)} million` : fix(v, 0);
    case 'hours': { const m = Math.round(v * 60); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; }
    default: return fix(v, 0);
  }
}
const sized = (r: Row, c: Place, v: number | string) => (r.key === 'people' && /United Nations/.test(c.people!.src) ? Math.round(+v / 100) * 100 : v);
export const text = (r: Row, c: Place, metric = true) => { const v = r.get(c); return v == null ? null : `${r.key === 'pax' && c.id === 'punta-cana' ? 'Over ' : ''}${show(r, sized(r, c, v), metric)}`.replace('Over 11.0', 'Over 11'); };
/** The same amount in both units. The switch on the page shows one of them. */
export const dual = (us: string, mt: string) => (us === mt ? esc(tight(us)) : `<span class="mt">${esc(tight(mt))}</span><span class="us">${esc(tight(us))}</span>`);
export const html = (r: Row, c: Place) => { if (r.key === 'country') return landHtml(c.country); const t = text(r, c); return t == null ? null : dual(text(r, c, false)!, t); };
/** "$189 to $358" */
export const hotel = (c: Place) => { if (!c.cost) return null; const a = val(c, 'hotelLow') as number, b = val(c, 'hotelHigh') as number; return a === b ? `$${a}` : `$${a} to $${b}`; };

const alike = (r: Row, l: Place[]) => l.every((c) => r.get(c) != null) && (!r.like || new Set(l.map(r.like)).size === 1);
/** Indexes of the places with the highest number. It is a fact about the number, not a verdict. Nobody has it when all are equal, one is missing or they were measured in different ways. */
export function highest(r: Row, places: Place[]): number[] {
  if (places.length < 2 || r.kind === 'text' || !alike(r, places)) return [];
  const v = places.map((c) => r.get(c) as number), seen = places.map((c) => text(r, c)!), top = seen[v.indexOf(Math.max(...v))], won = seen.flatMap((x, i) => (x === top ? [i] : []));
  return won.length === places.length ? [] : won;
}
export const esc = (s: string) => s.replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]!);

/** A number and its unit stay on the same line. */
export const tight = (s: string) => s.replace(/(\d) (°[CF]|mm|in|km|mi|million|h|min)(?![a-z])/g, '$1\u00a0$2');

/** The full address of a drawing, for structured data. */
export const imageUrl = (c: Pick<Place, 'photo'>) => `https://sidebytrip.com${c.photo}`;
/** The drawing of a place over its own pale color. */
export const photoHtml = (c: Pick<Place, 'id' | 'photo' | 'name'>, eager = false) => `<span class="ph art" style="--tint:${TINTS[c.id]}"><img src="${c.photo}" alt="${esc(`Drawing of ${ART[c.id]}, ${name(c)}`)}" width="600" height="400" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></span>`;
/** The names bar that stays in view above a long table. */
export const namesHtml = (places: Place[]) => `<div class="row"><div class="cols c${places.length}"><span></span>${places.map((c) => `<span>${photoHtml(c)}<b>${esc(name(c))}</b></span>`).join('')}</div></div>`;

export function tableHtml(places: Place[], link = true): string {
  const head = places.map((c, i) => `<th scope="col" class="c${i}">${places.length > 1 ? photoHtml(c) : ''}${link ? `<a href="/places/${c.id}/">${esc(name(c))}</a>` : esc(name(c))}<small>${landHtml(c.country)}</small></th>`).join('');
  const body = SECTIONS.map((s) => {
    const rows = s.rows.map((r) => {
      const t = places.map((c) => text(r, c)), top = highest(r, places), same = places.length > 1 && t.every((x) => x != null && x === t[0]);
      return `<tr${same ? ' class="same"' : ''}><th scope="row">${r.label}</th>${places.map((c, i) => { const v = html(r, c), after = v != null && r.after?.(c); return `<td class="c${i}"><div${top.includes(i) ? ' class="hi"' : ''}>${v ?? `<i class="na">${r.none}</i>`}${after ? `<small>${esc(after)}</small>` : ''}${top.includes(i) ? '<i class="sr"> (highest)</i>' : ''}</div></td>`; }).join('')}</tr>`;
    }).join('');
    return `<tbody id="${s.id}"><tr class="sec"><th colspan="${places.length + 1}" scope="rowgroup"><span>${s.title}</span>${s.about ? `<small>${s.about}</small>` : ''}</th></tr>${rows}</tbody>`;
  }).join('');
  return `<table class="cmp n${places.length}"><thead><tr><th scope="col"><span class="sr">Fact</span></th>${head}</tr></thead>${body}</table>`;
}
/** The switch between US and metric units. It changes every number of the page. */
export const unitsHtml = '<div class="per" role="group" aria-label="Units"><button type="button" data-units="metric" aria-pressed="true">Metric</button><button type="button" data-units="us" aria-pressed="false">US units</button></div>';

const poss = (c: Place) => `${name(c)}${/s$/.test(name(c)) ? "'" : "'s"}`;
/** What the numbers of these places do not share, or do not have. It goes under every table. */
export function notes(l: Place[]): string[] {
  const out: string[] = [], by = <T>(f: (c: Place) => T) => new Set(l.map(f)).size > 1, years = (c: Place) => c.climate.period.replace('-', ' to ');
  if (l.length > 1 && by((c) => c.climate.period)) out.push(`Weather averages cover different years: ${l.map((c) => `${years(c)} for ${name(c)}`).join(', ')}. No highest number is marked there.`);
  else for (const c of l) if (c.climate.period !== '1991-2020') out.push(`${poss(c)} weather averages cover ${years(c)}, the period its weather service gave the WMO.`);
  const wet = l.filter((c) => c.climate.days); if (wet.length > 1 && new Set(wet.map((c) => c.climate.wet)).size > 1) out.push(`A wet day is not the same everywhere: ${wet.map((c) => (c.climate.wet ? `${c.climate.wet} mm of rain or more in ${name(c)}` : `a limit that the source does not give in ${name(c)}`)).join(', ')}.`);
  for (const c of l) {
    if (!c.climate.rain) out.push(`We found no official rain averages for ${name(c)}. Its temperatures are our average of the daily records of its airport.`);
    if (c.climate.hi.includes(null)) out.push(`The official record of ${name(c)} has no average high for ${MONTHS[c.climate.hi.indexOf(null)]}.`);
    if (!c.cost) out.push(`The US government has no separate rate for ${name(c)}, so its costs are left out.`);
    if (c.id === 'kyoto') out.push('Kyoto has no airport of its own. Kansai, the one used here, also serves Osaka. The UN counts Kyoto inside the urban area of Osaka.');
    if (c.id === 'punta-cana') out.push('Punta Cana is a resort area that the UN does not count as a city of its own.');
    if (c.id === 'hong-kong') out.push('The UN counts only the largest urban area of Hong Kong here. Its new towns are counted apart.');
    if (c.id === 'bali') out.push('The number of people is for the urban area of Denpasar, the largest on Bali.');
    if (c.id === 'phuket') out.push('The number of people is for the urban area on Phuket, not the whole province.');
    if (c.id === 'venice') out.push('The number of people is for the historic city of Venice. The UN counts Mestre, on the mainland, apart.');
  }
  if (l.some((c) => c.airport.kind === 'boardings')) out.push(l.every((c) => c.airport.kind === 'boardings') ? 'US airports are counted by people who board a plane there, about half of all passengers.' : 'US airports are counted by people who board, and the others by everyone who passes through, so those numbers are not marked.');
  for (const c of l) if (c.airport.pax && c.airport.period !== '2025') out.push(`The passengers of ${c.airport.name} are for ${c.airport.period}.`);
  return out;
}

/** The places with the most, or the least, of one number. Ties included. */
export const lead = (list: Place[], key: string, least = false) => { const r = rowOf(key), v = list.filter((c) => r.get(c) != null), best = Math[least ? 'min' : 'max'](...v.map((c) => r.get(c) as number)); return { best, who: v.filter((c) => show(r, r.get(c)!) === show(r, best)), of: v.length }; };
/** "A, B and C" */
export const and = (l: string[]) => (l.length < 3 ? l.join(' and ') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);

/** Three quick facts for each of two places, with the higher number marked. */
export function duelFacts(a: Place, b: Place): [string, string] {
  const two = [a, b], rows = ['hot', 'sites'].map(rowOf);
  return two.map((c, i) => `<div><dt>Hotel</dt><dd>${hotel(c)?.replace(' to ', '-') ?? 'No rate'}</dd></div>` + rows.map((r) => { const top = highest(r, two).includes(i); return `<div${top ? ' class="win"' : ''}><dt>${r.key === 'sites' ? 'Heritage sites' : 'Warmest month'}</dt><dd>${html(r, c)}${top ? '<span class="sr"> (higher)</span>' : ''}</dd></div>`; }).join('')) as [string, string];
}
/** How far apart two places are in weather and cost, to suggest the closest ones. */
export const apart = (a: Place, b: Place) => ['hot', 'cold'].reduce((s, k) => s + Math.abs((val(a, k) as number) - (val(b, k) as number)) / 8, 0) + (a.cost && b.cost ? Math.abs((val(a, 'hotelLow') as number) - (val(b, 'hotelLow') as number)) / 120 : 1);

const WEIGH = ['hotelLow', 'hotelHigh', 'meals', 'hot', 'cold', 'mild', 'rain', 'wet', 'longest', 'people', 'pax', 'airkm', 'ny', 'sites'];
/** Where one place has clearly more than the other, the largest differences first. */
export function more(a: Place, b: Place): { r: Row; a: string; b: string }[] {
  const l = WEIGH.map(rowOf).flatMap((r) => {
    if (!alike(r, [a, b])) return []; const x = r.get(a) as number, y = r.get(b) as number, d = x - y; if (d <= 0 || text(r, a) === text(r, b)) return [];
    const score = r.kind === 'temp' ? (d >= 2 ? d / 8 : 0) : r.kind === 'hours' ? (d >= 0.5 ? d / 3 : 0) : r.key === 'sites' || r.key === 'mild' ? d * 0.3 : x >= y * 1.1 ? Math.min(2, Math.log(x / Math.max(y, 1))) : 0;
    return score ? [{ r, score }] : [];
  }).sort((x, y) => y.score - x.score);
  const hotels = l.filter((x) => /^hotel/.test(x.r.key)).slice(1);
  return l.filter((x) => !hotels.includes(x)).map(({ r }) => ({ r, a: html(r, a)!, b: html(r, b)! }));
}
/** Short sentences on how two places differ, only from their records. They stop before `max` letters. */
export function versus(a: Place, b: Place, max = 158): string {
  const out: string[] = [], hot = rowOf('hot'), cold = rowOf('cold'), same = text(hot, a) === text(hot, b);
  if (a.cost && b.cost) out.push(`US government hotel allowance: ${hotel(a)} a night in ${name(a)}, ${hotel(b)} in ${name(b)}.`);
  out.push(same ? `Both reach ${text(hot, a)} in the warmest month.` : `Warmest month: ${text(hot, a)} in ${name(a)}, ${text(hot, b)} in ${name(b)}.`);
  if (a.climate.rain && b.climate.rain) out.push(`Rain a year: ${text(rowOf('rain'), a)} and ${text(rowOf('rain'), b)}.`);
  if (!a.cost || !b.cost || !a.climate.rain) out.push(`Coldest month: ${text(cold, a)} and ${text(cold, b)}.`);
  return out.reduce((s, x) => (s.length + x.length + 1 <= max ? `${s} ${x}`.trim() : s), '');
}
/** Writes the numbers into a text: {paris.hot} becomes the value of that row, in both units. */
/** "25 in in Paris" reads badly in a sentence, so there it is "25 inches". */
export const spell = (t: string) => t.replace(/^1 in$/, '1 inch').replace(/(\d) in$/, '$1 inches');
export const fill = (t: string, by: (id: string) => Place, plain = false) => t.replace(/\{([\w+-]+)\.(\w+)\}/g, (_, id, key) => {
  const say = (r: Pick<Row, 'kind'>, v: number) => (plain ? show(r, v) : dual(show(r, v, false), show(r, v)));
  if (key === 'km') { const [a, b] = id.split('+').map(by); return say({ kind: 'dist' }, away(a.at, b.at)); }
  const c = by(id); if (key === 'hotLow') return say({ kind: 'temp' }, Math.max(...known(c.climate.lo))); if (key === 'coolHigh') return say({ kind: 'temp' }, Math.min(...known(c.climate.hi)));
  if (key === 'hotel') return hotel(c)!; if (key === 'hotMonth') return MONTHS[maxAt(c.climate.hi)]; if (key === 'coldMonth') return MONTHS[minAt(c.climate.lo)]; if (key === 'wetMonth') return MONTHS[maxAt(c.climate.rain!)]; if (key === 'dryMonth') return MONTHS[minAt(c.climate.rain!)]; const r = rowOf(key), v = r && text(r, c); if (v == null) throw new Error(`No ${key} for ${id}`); return key === 'country' ? v : plain ? spell(v) : dual(spell(text(r, c, false)!), v); });
