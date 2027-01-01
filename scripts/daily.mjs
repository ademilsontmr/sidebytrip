// The daily routine (docs/daily.md): one comparison, one new place, one news story, one guide and one correction. Used by the writer and by .github/workflows/daily.yml.
//   today              the job of this run and what came out today
//   next               the page to correct
//   pair               the next comparison of the queue, with all that the site knows of both places
//   new                the next new place of the queue, with its numbers and those of the place to compare it with
//   drawing            checks daily/drawing.svg and shows it beside the others in daily/drawing.png
//   place <id>         all that the site knows of one place, and the names that write each number in a text
//   read <url> [words] the text of a source exactly as the checker sees it, around the words
//   check              prints OK or every problem of the files in daily/ (exit 1)
//   register           puts them into the site and writes daily/log.json
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import { COLORS, drawing, sheet } from './drawing.mjs';
import { opinions } from './opinion.mjs';
import { official, open, plain } from './sources.mjs';
import { away, fill, hotel, MONTHS, ROWS, show, text } from '../src/lib/specs.ts';
import { found } from '../src/lib/sizes.ts';

const root = new URL('..', import.meta.url).pathname, at = (f) => root + f;
const json = (f) => JSON.parse(readFileSync(at(f), 'utf8')), save = (f, v) => writeFileSync(at(f), JSON.stringify(v, null, 1) + '\n');
const NY = (o) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York', ...o }).format(process.env.NOW ? new Date(process.env.NOW) : new Date());
export const PLAN = [['06', 'pair'], ['07', 'place'], ['08', 'news'], ['09', 'guide'], ['10', 'fix']];
const slugOf = (p) => `${p.a}-vs-${p.b}`, key = (p) => [p.a, p.b].sort().join();
/** The first comparison of the queue that is not on the site. */
export const nextPair = (queue, pairs) => { const q = queue.find(([a, b]) => !pairs.some((p) => key(p) === [a, b].sort().join())); return q ? { a: q[0], b: q[1] } : null; };

/** The first place of the queue that is not on the site, and the one to compare it with. Its numbers come from scripts/make-places.py, none from the writer. */
export const nextPlace = (queue, places) => queue.find((q) => !places.some((c) => c.id === q.place.id)) ?? null;
/** When no place is left, its hour goes to one more comparison. */
export const slots = (queue, places) => PLAN.map(([h, k]) => [h, k === 'place' && !nextPlace(queue, places) ? 'pair' : k]);

/** The numbers written in a text, without thousands separators: "$30,920 and 1.5" -> 30920, 1.5 */
export const numbers = (s) => [...plain(s).replace(/(\d),(?=\d{3}(?!\d))/g, '$1').matchAll(/\d+(?:\.\d+)?/g)].map(([n]) => String(+n));
const UNIT = { inches: 'in', inch: 'in', miles: 'mi', mile: 'mi', kilometers: 'km', kilometres: 'km', hours: 'h', hour: 'h' };
/** Each number with its unit: "$487 and 26 °C" -> ["487", "$"], ["26", "°C"] */
const measured = (s) => [...plain(s).replace(/(\d),(?=\d{3}(?!\d))/g, '$1').matchAll(/(\$)?(?<![\d.])(\d+(?:\.\d+)?)(?:\s?(°C|°F|mm\b|km\b|kilomet(?:er|re)s\b|mi\b|miles?\b|in(?:ch|ches)\b|hours?\b|million\b|V\b|%))?/g)].map(([, d, n, u]) => [String(+n), d ?? UNIT[u] ?? u ?? '']);
/** What can be said of a place of the site: each row, each month and each season, in both units. Kept as "26 °C" and as "26". */
export function values(c, sights = []) {
  const all = new Set(), say = (t) => t && measured(t.replace(/(\d) in$/, '$1 inches')).forEach(([n, u]) => all.add(n).add(`${n} ${u}`)), both = (kind, v) => v != null && [true, false].forEach((m) => say(show({ kind }, v, m)));
  for (const r of ROWS) { say(text(r, c)); say(text(r, c, false)); }
  for (const k of ['hi', 'lo']) c.climate[k].forEach((v) => both('temp', v)); c.climate.rain?.forEach((v) => both('rain', v)); c.climate.days?.forEach((v) => both('count', v == null ? null : Math.round(v)));
  c.cost?.seasons.forEach((s) => say(`$${s[2]}`)); if (c.cost) say(`$${c.cost.mealsHigh}`);
  c.heritage.forEach((x) => say(`${x.year} ${x.name}`)); say(c.climate.period); say(c.airport.period); if (c.people) say(String(c.people.v));
  // The sights were checked at their own pages. Their sizes are also shown in feet.
  for (const x of sights) { say(x.text); found(x.text).forEach((f) => say(f[1])); }
  return all;
}
/** The places that a text names. */
export const named = (t, places) => places.filter((c) => [c.name, c.id.replace(/-/g, ' ')].some((n) => new RegExp(`(?<![a-z])${n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z])`).test(t.toLowerCase())));
const free = (n) => /^20(2[4-9]|3\d)$/.test(n) || (Number.isInteger(+n) && +n <= 10); // years and small counts
/** The numbers of a text that no quote proves and that are not of the places it names, in the unit it gives. A price or a temperature always needs proof, even when it is small. */
export function unproven(t, places, known, sights = {}) {
  const own = places.map((c) => values(c, sights[c.id])); if (places.length > 1) own.push(new Set(places.flatMap((a) => places.filter((b) => b !== a).flatMap((b) => [true, false].flatMap((m) => measured(show({ kind: 'dist' }, away(a.at, b.at), m)).flatMap(([n, u]) => [n, `${n} ${u}`]))))));
  return [...new Set(measured(t).filter(([n, u]) => !known.has(n) && !(free(n) && !/[$°]/.test(u)) && !own.some((v) => v.has(u ? `${n} ${u}` : n))).map(([n, u]) => (u === '$' ? `$${n}` : `${n} ${u}`.trim())))];
}
const words = (s) => plain(s).toLowerCase().match(/[a-z0-9$%.']+/g) ?? [];
const runs = (s, n) => { const w = words(s); return new Set(w.slice(0, Math.max(0, w.length - n + 1)).map((_, i) => w.slice(i, i + n).join(' '))); };
const prose = (md) => md.replace(/^---.*?\n---\n/s, '').replace(/\]\([^)]*\)/g, ']').replace(/[#|*[\]>-]/g, ' ');
const textOf = (l) => l.flat().join('\n'), bare = (t) => t.replace(/\{[^}]*\}/g, ' ');
const articles = () => ['news', 'guides'].flatMap((k) => readdirSync(at(`src/content/${k}`)).filter((f) => f.endsWith('.md')).map((f) => { const md = readFileSync(at(`src/content/${k}/${f}`), 'utf8'); return { kind: k, slug: f.slice(0, -3), path: `/${k}/${f.slice(0, -3)}/`, md, head: parse(md.split(/^---$/m)[1]) }; }));
const FILES = ['pair.json', 'place.json', 'drawing.svg', 'drawing.png', 'news.json', 'news.md', 'guide.json', 'guide.md', 'fix.json', 'fix.md'];

/** What came out today and the job of this run. */
export function plan(log, date = NY({ dateStyle: 'short' }), hour = NY({ hour: '2-digit' }).slice(0, 2), slots = PLAN) {
  const done = log.filter((x) => x.date === date), left = slots.map(([h, kind]) => ({ h, kind }));
  for (const x of done) { const i = left.findIndex((s) => s.kind === x.kind); if (i >= 0) left.splice(i, 1); }
  const mine = slots.find(([h]) => h === hour);
  if (mine) return { done, job: left.some((s) => s.h === hour) || (mine[1] === 'pair' && left.some((s) => s.kind === 'pair')) ? mine[1] : null };
  return { done, job: left[0]?.kind ?? null }; // the last run of the day makes up for one that failed
}
/** The page to correct: two places for each comparison and each article, the ones never checked first. */
export function nextFix(log, places, pairs, reads) {
  const turn = log.filter((x) => x.kind === 'fix').length % 4, last = (p) => log.filter((x) => x.path === p).at(-1)?.date ?? '';
  const list = turn === 3 ? reads.map((a) => ({ path: a.path, last: last(a.path) || a.head.date })) : turn === 1 ? pairs.map((p) => `/compare/${slugOf(p)}/`).map((path) => ({ path, last: last(path) })) : places.map((c) => `/places/${c.id}/`).map((path) => ({ path, last: last(path) }));
  return list.sort((a, b) => a.last.localeCompare(b.last))[0].path;
}

/** Opens every source again and looks for each quote in it. Returns the numbers that are proven. */
async function prove(proof, bad) {
  const known = new Set(), texts = [], good = [];
  if (!Array.isArray(proof) || !proof.length) { bad.push('no proof'); return { known, texts, good }; }
  await Promise.all(proof.map(async (p, i) => {
    const q = plain(p.quote ?? '');
    if (q.length < 8 || q.length > 400) return bad.push(`proof ${i + 1}: the quote needs 8 to 400 characters`);
    let page; try { page = await open(p.url); } catch (e) { return bad.push(`proof ${i + 1}: ${p.url} did not open (${e.message}). Use another source`); }
    texts.push(page);
    if (!page.text.toLowerCase().includes(q.toLowerCase())) return bad.push(`proof ${i + 1}: this is not in ${p.url}: "${q.slice(0, 120)}"`);
    good.push(p); numbers(q).forEach((n) => known.add(n));
  }));
  return { known, texts, good };
}
/** Sums that the text may use: "36445 - 34540 = 1905", with both numbers proven. */
function sums(list, known, bad, extra = new Set()) {
  const has = (x) => known.has(x) || extra.has(x);
  for (const s of list ?? []) {
    const m = String(s).match(/^([\d.]+) ([-+*/]) ([\d.]+) = ([\d.]+)$/); if (!m) { bad.push(`math: write "a - b = c", not "${s}"`); continue; }
    const [, a, o, b, c] = m, r = { '-': a - b, '+': +a + +b, '*': a * b, '/': a / b }[o], places = (c.split('.')[1] ?? '').length;
    if (!has(String(+a)) || !(has(String(+b)) || (['*', '/'].includes(o) && ([100, 1000].includes(+b) || (Number.isInteger(+b) && +b <= 16))))) bad.push(`math: a number of "${s}" is not proven`);
    else if (Math.abs(r - c) > 0.5 / 10 ** places + 1e-9) bad.push(`math: "${s}" is wrong`); else known.add(String(+c));
  }
}
const STOCK = /\b(delve|game[- ]changer|in today's|look no further|when it comes to|it's worth noting|in conclusion|whether you're|elevate your|navigate the|unlock the (?:power|potential|full|future)|seamless|cutting-edge|boasts|testament to|bustling|ever-evolving|buckle up)\b/i;
function style(name, text, bad) {
  if (/[—–]/.test(text)) bad.push(`${name}: no long dashes`);
  const m = text.match(STOCK); if (m) bad.push(`${name}: stock phrase "${m[0]}"`);
  if (/\b(as an ai|language model|i cannot|lorem)\b/i.test(text) || /\b(TODO|TEST)\b/.test(text)) bad.push(`${name}: text that does not belong on the site`);
}
const MIN_WORDS = 900;
/** Signs of a text that does not read like a person talking to another. */
export function natural(body, bad) {
  const parts = body.split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p && !/^(#|\||[-*] |\d+\. )/.test(p)), sentences = parts.flatMap((p) => prose(p).split(/(?<=[.?!])\s+(?=[A-Z"$])/)).filter((s) => words(s).length);
  for (const p of parts) if (words(prose(p)).length > 85) bad.push(`tone: paragraph of ${words(prose(p)).length} words, split it: "${p.slice(0, 60)}"`);
  for (const s of sentences) if (words(s).length > 38) bad.push(`tone: sentence of ${words(s).length} words: "${s.slice(0, 80)}"`);
  sentences.forEach((s, i) => { const w = words(s)[0]; if (i > 1 && w === words(sentences[i - 1])[0] && w === words(sentences[i - 2])[0]) bad.push(`tone: three sentences in a row start with "${w}": "${s.slice(0, 60)}"`); });
  const bullets = (body.match(/^\s*([-*]|\d+\.) .*$/gm) ?? []).join(' '); if (words(bullets).length > words(prose(body)).length * 0.35) bad.push('tone: too much in lists, write it as text');
  const heads = [...body.matchAll(/^## (.*)$/gm)].map(([, h]) => h); if (heads.some((h) => /^(introduction|overview|conclusion|summary|final thoughts|key takeaways|the bottom line)$/i.test(h.trim()))) bad.push('tone: a heading must say what its section answers');
}
/** No sentence of ours twice, and nothing copied from a source. */
function original(name, text, others, texts, bad) {
  const mine = runs(text, 9);
  for (const o of others) { const hit = [...runs(o.text, 9)].find((r) => mine.has(r)); if (hit) bad.push(`${name}: also in ${o.name}: "${hit}"`); }
  const long = runs(text, 11);
  for (const { text: t } of texts) { const hit = [...runs(t, 11)].find((r) => long.has(r) && (r.match(/[a-z]{3,}/g) ?? []).length > 6); if (hit) bad.push(`${name}: copied from a source: "${hit}"`); }
}

/** A text of a comparison or of a place: its numbers are names between braces, filled from the data. */
function checkText(name, l, S, allowed, bad, known, others, texts, least) {
  if (!Array.isArray(l) || l.length < 2 || l.length > 4 || l.some((x) => !Array.isArray(x) || x.length !== 2 || x.some((t) => typeof t !== 'string') || x[0].length > 60)) return bad.push(`${name}: 2 to 4 sections of ["Heading", "Text"]`);
  const raw = textOf(l), by = (id) => { const c = S.places.find((x) => x.id === id); if (!c || !allowed.includes(id)) throw new Error(`{${id}...} is not a place of this text`); return c; };
  if (/[<>]|\]\(/.test(raw)) bad.push(`${name}: plain text, without HTML or links`);
  let full; try { full = fill(raw, by, true); } catch (e) { return bad.push(`${name}: ${e.message}`); }
  if (/[{}]|undefined|NaN/.test(full)) bad.push(`${name}: a name between braces is not written right`);
  if (/\$\d|\d+ ?°|\d+ (?:inches|mm|in a year)/.test(raw)) bad.push(`${name}: prices, temperatures and rain are written as {paris.hot}, never as digits`);
  for (const [n] of measured(bare(raw)).filter(([n]) => !known.has(n) && !free(n))) bad.push(`${name}: ${n} is in no quote`);
  const n = words(full).length; if (n < least || n > 190) bad.push(`${name}: ${n} words, and it needs ${least} to 190`);
  for (const o of new Set(opinions(full))) bad.push(`${name}: opinion: "${o}"`);
  const mine = raw.split(/(?<=[.!?])\s+|\n/).filter((x) => x.length > 40); for (const o of others) { const hit = mine.find((x) => o.text.includes(x)); if (hit) bad.push(`${name}: also in ${o.name}: "${hit.slice(0, 80)}"`); }
  for (const s of full.split(/(?<=[.?!])\s+|\n/)) if (words(s).length > 38) bad.push(`${name}: sentence of ${words(s).length} words: "${s.slice(0, 80)}"`);
  const rank = full.match(/\b(?:(?:on|of|in) (?:this|our) (?:site|list)|(?:places|cities) (?:here|on this site|we (?:have|cover|compare))|our [A-Z]\w+ (?:list|places))\b/); if (rank) bad.push(`${name}: "${rank[0]}": new places arrive every day, so nothing is ranked against the whole site`);
  style(name, raw, bad); original(name, bare(raw), others.map((o) => ({ ...o, text: bare(o.text) })), texts, bad);
}
const DATES = (d) => { const x = new Date(`${d}T12:00:00Z`), f = (o) => x.toLocaleDateString('en-US', { timeZone: 'UTC', ...o }), y = d.slice(0, 4), day = +d.slice(8); return [d, `${f({ month: 'long' })} ${day}, ${y}`, `${f({ month: 'short' })} ${day}, ${y}`, `${f({ month: 'short' })}. ${day}, ${y}`, `${day} ${f({ month: 'long' })} ${y}`, `${+d.slice(5, 7)}/${day}/${y}`, `${d.slice(5, 7)}/${d.slice(8)}/${y}`, d.replaceAll('-', '')]; };
async function checkArticle(kind, d, md, S, bad, old) {
  const m = md.match(/^---\n(.*?)\n---\n(.+)$/s); if (!m) { bad.push('article: no front matter'); return { facts: 0 }; }
  let head; try { head = parse(m[1]); } catch (e) { bad.push(`front matter: ${e.message}`); return { facts: 0 }; }
  const { known, texts } = await prove(d.proof, bad), body = m[2];
  if (!old) {
    if (!/^[a-z0-9]+(-[a-z0-9]+){2,9}$/.test(d.slug ?? '')) bad.push('slug: 3 to 10 words');
    if (S.reads.some((a) => a.slug === d.slug)) bad.push('slug: this article exists');
    const set = (s) => new Set(words(s).filter((w) => w.length > 3)), t = set(head.title ?? '');
    for (const a of S.reads) { const o = set(a.head.title), same = [...t].filter((w) => o.has(w)).length; if (same / Math.min(t.size, o.size) > 0.7) bad.push(`title: too close to ${a.path}`); }
  }
  if (!(head.title?.length <= 60) || !(head.description?.length >= 90 && head.description.length <= 155)) bad.push('title up to 60 characters, description 90 to 155');
  if (!(head.short?.length >= 2 && head.short.length <= 4)) bad.push('short: 2 to 4 lines');
  for (const id of head.places ?? []) if (!S.places.some((x) => x.id === id)) bad.push(`places: unknown ${id}`);
  if (!head.places?.length) bad.push('places: at least one, and the first gives the drawing');
  for (const k of Object.keys(head)) if (!['title', 'description', 'date', 'updated', 'order', 'places', 'caption', 'types', 'short', 'sources'].includes(k)) bad.push(`front matter: unknown ${k}`);
  const TYPES = ['/europe/', '/asia/', '/united-states/', '/latin-america/', '/middle-east-and-africa/', '/oceania/']; for (const t of head.types ?? []) if (!TYPES.includes(t)) bad.push(`types: only ${TYPES.join(' ')}`);
  if (/^# |<[a-z]|\{/im.test(body)) bad.push('body: Markdown only, without the title, HTML or braces');
  const all = [head.title, head.description, ...(head.short ?? []), prose(md)].join('\n');
  // A number of a place can be used where the text names that place: in its row of a table, or in its section.
  const about = S.places.filter((c) => head.places?.includes(c.id) || body.includes(`](/places/${c.id}/)`));
  sums(d.math, known, bad, new Set(about.flatMap((c) => [...values(c, S.sights[c.id])])));
  const say = (t, l, where) => unproven(t, l, known, S.sights).forEach((n) => bad.push(`${n} (${where}) is in no quote and is not of a place named there`));
  say([head.title, head.description, ...(head.short ?? [])].join('\n'), about, 'title, description or short');
  for (const part of body.split(/^(?=## )/m)) {
    const title = part.match(/^## (.*)/)?.[1] ?? 'opening', rows = part.split('\n').filter((l) => l.startsWith('|')), t = prose(part.split('\n').filter((l) => !l.startsWith('|')).join('\n')), here = named(t, S.places);
    // A table about one place, such as its months, can name it above the table.
    say(t, here, `section "${title}"`); for (const l of rows) { const own = named(prose(l), S.places); say(prose(l), own.length ? own : here, `table of "${title}"`); }
  }
  const src = (head.sources ?? []).map((s) => s.url), quoted = new Set(d.proof?.map((p) => p.url));
  for (const u of src) if (!quoted.has(u)) bad.push(`sources: no proof comes from ${u}`);
  for (const u of quoted) if (!src.includes(u)) bad.push(`sources: ${u} is used but not listed`);
  if (src.length > 5) bad.push('sources: at most 5');
  const hosts = new Set(src.map((u) => new URL(u).hostname.split('.').slice(-2).join('.')));
  if (!src.some(official) && hosts.size < 2) bad.push('sources: a page of a government or of an official body, or two different sites');
  for (const o of new Set(opinions(all))) bad.push(`opinion: "${o}"`);
  const n = words(prose(body)).length, floor = old ? Math.min(MIN_WORDS, words(prose(old.md)).length * 0.9) : MIN_WORDS, h2 = (body.match(/^## /gm) ?? []).length, links = (body.match(/\]\(\//g) ?? []).length;
  if (n < floor) bad.push(`body: ${n} words, and it needs ${Math.ceil(floor)}. Add facts that help the reader, never padding`);
  if (!old && h2 < 4) bad.push(`body: ${h2} headings, and it needs 4`);
  if (!old) natural(body, bad);
  if (links < 2) bad.push('body: at least 2 links to our pages');
  if (/\]\(\/[^)]*[^/)]\)/.test(body)) bad.push('body: internal links end with a slash');
  if (kind === 'news' && !old) {
    const age = (Date.parse(NY({ dateStyle: 'short' })) - Date.parse(d.happened)) / 864e5;
    if (!(age >= 0 && age <= 21)) bad.push('happened: the day of the news, up to 21 days ago');
    else if (!texts.some((p) => DATES(d.happened).some((x) => p.text.includes(x) || p.raw.includes(x)))) bad.push(`happened: no source shows the date ${d.happened}`);
  }
  style('article', all, bad);
  const own = (t) => prose(t.replace(/^\|.*$/gm, ''));
  original('article', own(md), [...S.reads.filter((a) => a.path !== old?.path).map((a) => ({ name: a.path, text: own(a.md) })), ...S.prior.map((o) => ({ ...o, text: bare(o.text) }))], texts, bad);
  return { head, facts: new Set(d.proof?.map((p) => plain(p.quote ?? ''))).size };
}

/** Who sells, reviews or only repeats others. The facts of a sight come from its own page or from the tourism board. */
const SELLERS = /^https:\/\/(?:[\w-]+\.)*(?:tripadvisor|yelp|booking|expedia|viator|getyourguide|klook|kayak|airbnb|hotels|agoda|wikipedia|wikivoyage|lonelyplanet|timeout|google)\.[a-z.]+(?:\/|$)/i;
const have = (f) => existsSync(at(`daily/${f}`));
const only = (d, keys, bad) => { for (const k of Object.keys(d)) if (!keys.includes(k)) bad.push(`unknown "${k}": only ${keys.join(', ')}`); };
/** Checks what is in daily/. Returns the job, ready to be put into the site. */
async function check() {
  const S = { places: json('src/data/places.json'), pairs: json('src/data/pairs.json'), about: json('src/data/about.json'), sights: json('src/data/sights.json'), queue: json('data/queue.json'), ready: json('data/places-queue.json'), reads: articles(), log: json('daily/log.json') }, bad = [], name = (id) => S.places.find((c) => c.id === id)?.name;
  S.prior = [...S.pairs.map((p) => ({ name: slugOf(p), text: textOf(p.text) })), ...Object.entries(S.about).map(([id, l]) => ({ name: `the text of ${id}`, text: textOf(l) }))];
  const kinds = ['pair', 'place', 'news', 'guide', 'fix'].filter((k) => have(`${k}.json`)); let job = {};
  if (kinds.length !== 1) return { bad: [`daily/ must hold exactly one job, and it holds: ${kinds.join(', ') || 'nothing'}`] };
  const kind = kinds[0]; let d; try { d = json(`daily/${kind}.json`); } catch (e) { return { bad: [`daily/${kind}.json: ${e.message}`] }; }
  const two = (good) => { if (new Set(good.map((p) => plain(p.quote))).size < 2) bad.push('proof: at least two quotes for what the text says besides the numbers of the site'); };
  if (kind === 'pair') {
    const q = nextPair(S.queue, S.pairs); if (!q) return { bad: ['pair: the queue is over'] };
    if (d.a !== q.a || d.b !== q.b) return { bad: [`pair: the next one of the queue is ${slugOf(q)}`] };
    only(d, ['a', 'b', 'text', 'proof'], bad); const { known, texts, good } = await prove(d.proof, bad); two(good);
    if (!good.some((p) => official(p.url)) && new Set(good.map((p) => new URL(p.url).hostname)).size < 2) bad.push('proof: a page of a government or of an official body, or two different sites');
    checkText(`pair ${slugOf(q)}`, d.text, S, [q.a, q.b], bad, known, S.prior, texts, 90);
    const raw = JSON.stringify(d.text ?? ''); for (const id of [q.a, q.b]) if (!raw.includes(`{${id}.`)) bad.push(`pair: no number of ${id}`); if ((raw.match(/\{/g) ?? []).length < 4) bad.push('pair: at least four numbers, written as {paris.hot}');
    job = { kind, facts: new Set(raw.match(/\{[^}]+\}/g)).size + good.length, path: `/compare/${slugOf(q)}/`, title: `${name(q.a)} vs ${name(q.b)}`, proof: d.proof, changed: true, new: true, what: [], images: [slugOf(q)], put() { save('src/data/pairs.json', [...S.pairs, { a: q.a, b: q.b, text: d.text }]); } };
  } else if (kind === 'place') {
    const q = nextPlace(S.ready, S.places); if (!q) return { bad: ['place: the queue is over'] };
    if (d.id !== q.place.id) return { bad: [`place: the next one of the queue is ${q.place.id}`] };
    only(d, ['id', 'tint', 'art', 'about', 'sights', 'compare', 'proof'], bad);
    const c = q.place, T = { ...S, places: [...S.places, c] }, rival = S.places.find((x) => x.id === q.rival), p = { a: c.id, b: q.rival, text: d.compare }, { known, texts, good } = await prove(d.proof, bad); if (!rival) bad.push(`place: ${q.rival} is not on the site`);
    checkText(`the text of ${c.id}`, d.about, T, [c.id], bad, known, [...S.prior, { name: 'the comparison', text: textOf(d.compare ?? []) }], texts, 50);
    checkText(`compare ${slugOf(p)}`, d.compare, T, [c.id, q.rival], bad, known, S.prior, texts, 90);
    const raw = JSON.stringify(d.compare ?? ''), mine = JSON.stringify(d.about ?? ''); for (const id of [c.id, q.rival]) if (!raw.includes(`{${id}.`)) bad.push(`compare: no number of ${id}`); if ((raw.match(/\{/g) ?? []).length < 4) bad.push('compare: at least four numbers, written as {paris.hot}'); if (!mine.includes('{')) bad.push('about: at least one number of the place, written as {paris.hot}');
    const l = Array.isArray(d.sights) ? d.sights : []; if (l.length !== 6 || new Set(l.map((x) => x.name)).size !== 6) bad.push('sights: six different ones');
    for (const x of l) {
      const n = `sights: ${x.name}`; if (!x.name || x.name.length > 60 || !x.publisher || x.publisher.length > 60 || Object.keys(x).some((k) => !['name', 'text', 'url', 'publisher'].includes(k))) bad.push(`${n}: only name, text, url and publisher, names up to 60 characters`);
      if (!(x.text?.length >= 70 && x.text.length <= 235)) { bad.push(`${n}: 70 to 235 characters, and it has ${x.text?.length ?? 0}`); continue; }
      if (/[{}<>]/.test(x.text)) bad.push(`${n}: plain text, without braces or HTML`); if (/\$|\u20ac|\u00a3|\u00a5|\b(?:tickets?|admission) (?:costs?|is|are)\b/i.test(x.text)) bad.push(`${n}: no ticket price, it changes`);
      const own = good.filter((y) => y.url === x.url), nums = new Set(own.flatMap((y) => numbers(y.quote))); if (!own.length) bad.push(`${n}: needs a quote from its own page, ${x.url}`);
      for (const v of numbers(x.text)) if (!nums.has(v) && !(Number.isInteger(+v) && +v <= 10)) bad.push(`${n}: ${v} is in no quote of ${x.url}`);
      if (SELLERS.test(x.url ?? '')) bad.push(`${n}: not a seller, a review site or an encyclopedia. Use the page of the sight, the city or the tourism board`);
      for (const o of new Set(opinions(x.text))) bad.push(`${n}: opinion: "${o}"`); style(n, `${x.name} ${x.text} ${x.publisher}`, bad); original(n, x.text, [{ name: 'the text of the page', text: bare(textOf(d.about ?? [])) }, { name: 'the comparison', text: bare(textOf(d.compare ?? [])) }, ...S.prior.map((o) => ({ ...o, text: bare(o.text) }))], texts, bad);
    }
    if (!(d.art?.length >= 8 && d.art.length <= 60) || /[{}<>.]/.test(d.art) || opinions(d.art).length) bad.push('art: what the drawing shows, in 8 to 60 characters, such as "the Eiffel Tower"');
    const svg = have('drawing.svg') ? readFileSync(at('daily/drawing.svg'), 'utf8').trim() + '\n' : ''; if (!svg) bad.push('drawing: daily/drawing.svg is missing'); else bad.push(...await drawing(svg, d.tint));
    job = { kind, facts: new Set((raw + mine).match(/\{[^}]+\}/g)).size + good.length, path: `/places/${c.id}/`, title: c.name, proof: d.proof, changed: true, new: true, what: [`Lugar novo, comparado com ${rival?.name}`], images: [c.id, slugOf(p)], put() {
      const file = 'src/data/places.json'; writeFileSync(at(file), readFileSync(at(file), 'utf8').replace(/\n\]\s*$/, () => `,\n${JSON.stringify(c)}\n]\n`));
      save('src/data/about.json', { ...S.about, [c.id]: d.about }); save('src/data/sights.json', { ...S.sights, [c.id]: l }); save('src/data/pairs.json', [...S.pairs, p]); writeFileSync(at(`public/place/${c.id}.svg`), svg);
      const [tints, art, ...rest] = readFileSync(at('src/lib/tints.ts'), 'utf8').split('\n};'); writeFileSync(at('src/lib/tints.ts'), [`${tints}\n  '${c.id}': ${d.tint},`, `${art}\n  '${c.id}': ${JSON.stringify(d.art)},`, ...rest].join('\n};'));
    } };
  } else if (kind !== 'fix') {
    if (!have(`${kind}.md`)) return { bad: [`no daily/${kind}.md`] };
    only(d, ['slug', 'happened', 'math', 'proof'], bad);
    const md = readFileSync(at(`daily/${kind}.md`), 'utf8'), dir = kind === 'news' ? 'news' : 'guides', { head, facts } = await checkArticle(kind, d, md, S, bad);
    job = { kind, facts, path: `/${dir}/${d.slug}/`, title: head?.title, proof: d.proof, changed: true, new: true, what: [], images: [`${dir}-${d.slug}`],
      put() { const day = NY({ dateStyle: 'short' }); writeFileSync(at(`src/content/${dir}/${d.slug}.md`), md.replace(/^---\n(.*?)\n---\n/s, (_, h) => `---\n${h.split('\n').filter((l) => !/^(date|updated|order):/.test(l)).join('\n')}\ndate: "${day}"\n---\n`)); } };
  } else {
    const want = nextFix(S.log, S.places, S.pairs, S.reads);
    if (d.path !== want) return { bad: [`fix: the page of today is ${want}`] };
    only(d, ['path', 'changed', 'what', 'open', 'about', 'sights', 'text', 'math', 'proof'], bad);
    if (!Array.isArray(d.what) || (!d.what.length && d.changed)) bad.push('what: one short line in Portuguese for each correction');
    const place = S.places.find((c) => `/places/${c.id}/` === d.path), pair = S.pairs.find((p) => `/compare/${slugOf(p)}/` === d.path), same = (changed) => { if (Boolean(d.changed) !== changed) bad.push(`fix: "changed" says ${d.changed}, but the text ${changed ? 'changed' : 'is the same'}`); };
    const base = { kind, path: d.path, proof: d.proof, what: d.what ?? [], open: d.open ?? [], images: [] };
    if (place || pair) {
      const { known, texts, good } = await prove(d.proof, bad); two(good);
      if (pair) {
        const next = d.text ?? pair.text, changed = JSON.stringify(next) !== JSON.stringify(pair.text); same(changed); numbers(bare(textOf(pair.text))).forEach((n) => known.add(n));
        if (changed) checkText(`pair ${slugOf(pair)}`, next, S, [pair.a, pair.b], bad, known, S.prior.filter((o) => o.name !== slugOf(pair)), texts, 80);
        job = { ...base, facts: good.length, title: `${name(pair.a)} vs ${name(pair.b)}`, changed, put() { if (changed) save('src/data/pairs.json', S.pairs.map((p) => (p === pair ? { ...p, text: next } : p))); } };
      } else {
        let raw = JSON.stringify(S.about[place.id]); const was = raw, sights = structuredClone(S.sights[place.id]);
        for (const e of d.about ?? []) { const o = JSON.stringify(e.old ?? '').slice(1, -1), n = o ? raw.split(o).length - 1 : 0; if (n !== 1) bad.push(`about: the "old" words must be in the text exactly once, and they are there ${n} times`); else raw = raw.replace(o, () => JSON.stringify(e.new).slice(1, -1)); }
        for (const e of d.sights ?? []) {
          const x = sights.find((y) => y.name === e.name); if (!x) { bad.push(`sights: no "${e.name}" on this page`); continue; }
          if (!(e.text?.length >= 70 && e.text.length <= 235)) bad.push(`sights: ${e.name}: 70 to 235 characters`);
          const old = new Set(numbers(x.text)); for (const n of numbers(e.text ?? '')) if (!old.has(n) && !known.has(n) && !free(n)) bad.push(`sights: ${e.name}: ${n} is in no quote`);
          for (const o of new Set(opinions(e.text ?? ''))) bad.push(`sights: opinion: "${o}"`); style(`sights ${e.name}`, e.text ?? '', bad); original(`sights ${e.name}`, e.text ?? '', [], texts, bad);
          if (!good.some((p) => p.url === (e.url ?? x.url))) bad.push(`sights: ${e.name}: needs a quote from ${e.url ?? x.url}`); x.text = e.text; if (e.url) { x.url = e.url; if (!e.publisher) bad.push(`sights: ${e.name}: a new page needs its publisher`); } if (e.publisher) x.publisher = e.publisher;
        }
        const changedAbout = raw !== was, changed = changedAbout || JSON.stringify(sights) !== JSON.stringify(S.sights[place.id]); same(changed); numbers(bare(textOf(S.about[place.id]))).forEach((n) => known.add(n));
        const next = JSON.parse(raw); if (changedAbout) checkText(`the text of ${place.id}`, next, S, [place.id], bad, known, S.prior.filter((o) => o.name !== `the text of ${place.id}`), texts, 50);
        job = { ...base, facts: good.length, title: place.name, changed, put() { if (changed) { save('src/data/about.json', { ...S.about, [place.id]: next }); save('src/data/sights.json', { ...S.sights, [place.id]: sights }); } } };
      }
    } else {
      const a = S.reads.find((x) => x.path === d.path), md = have('fix.md') ? readFileSync(at('daily/fix.md'), 'utf8') : a.md, changed = prose(md).trim() !== prose(a.md).trim() || ['title', 'description', 'short'].some((k) => JSON.stringify(parse(md.split(/^---$/m)[1])?.[k]) !== JSON.stringify(a.head[k]));
      const { head, facts } = await checkArticle(a.kind === 'news' ? 'news' : 'guide', d, md, S, bad, a); same(changed);
      job = { ...base, facts, title: head?.title, changed, images: head?.title !== a.head.title ? [`${a.kind}-${a.slug}`] : [],
        put() { if (!changed) return; const day = NY({ dateStyle: 'short' }), keep = a.md.match(/^(date|order):.*$/gm); writeFileSync(at(`src/content/${a.kind}/${a.slug}.md`), md.replace(/^---\n(.*?)\n---\n/s, (_, h) => `---\n${h.split('\n').filter((l) => !/^(date|updated|order):/.test(l)).join('\n')}\n${keep.join('\n')}\n${day > a.head.date ? `updated: "${day}"\n` : ''}---\n`)); } };
    }
  }
  return { bad: [...new Set(bad)], job, log: S.log };
}

/** All that the site knows of a place, for the writer. */
function card(c, about, sights) {
  const row = (l, kind) => l?.map((v, i) => `${MONTHS[i].slice(0, 3)} ${v == null ? '?' : show({ kind }, v)}`).join(', ') ?? 'no record';
  console.log(`\n${c.id}: ${c.name}, ${c.country}, ${c.region}`);
  for (const r of ROWS) { const v = text(r, c); console.log(`  {${c.id}.${r.key}} ${r.label}: ${v ?? `${r.none} (do not use it)`}${v && r.after?.(c) ? ` (${r.after(c)})` : ''}`); }
  console.log(`  {${c.id}.hotel} ${hotel(c) ?? 'no rate (do not use it)'}   also hotLow (warmest month, average low), coolHigh (coldest month, average high), hotMonth, coldMonth${c.climate.rain ? ', wetMonth, dryMonth' : ''}`);
  console.log(`  highs: ${row(c.climate.hi, 'temp')}\n  lows: ${row(c.climate.lo, 'temp')}\n  rain: ${row(c.climate.rain, 'rain')}\n  weather years: ${c.climate.period}`);
  if (c.cost) console.log(`  hotel seasons: ${c.cost.seasons.map((s) => `${s[0]} to ${s[1]} $${s[2]}`).join('; ')} (rate of ${c.cost.since})`);
  console.log(`  World Heritage: ${c.heritage.map((x) => `${x.name} (${x.year})`).join('; ') || 'none'}\n  text: ${about.map((x) => x.join(': ')).join(' / ')}`); sights.forEach((x) => console.log(`  sight: ${x.name}: ${x.text} ${x.url} (${x.publisher})`));
}
const [cmd, ...args] = process.argv[1]?.endsWith('daily.mjs') ? process.argv.slice(2) : [];
const cards = (ids) => { const l = json('src/data/places.json'), a = json('src/data/about.json'), s = json('src/data/sights.json'); return ids.map((id) => { const c = l.find((x) => x.id === id); if (!c) throw new Error(`no place ${id}`); card(c, a[id], s[id]); return c; }); };
if (cmd === 'today') { const q = json('data/places-queue.json'), l = json('src/data/places.json'), p = plan(json('daily/log.json'), undefined, undefined, slots(q, l)); console.log(`New York: ${NY({ dateStyle: 'short', timeStyle: 'short' })}`); p.done.forEach((x) => console.log(`done: ${x.kind} ${x.path}`)); console.log(p.job ? `JOB OF THIS RUN: ${p.job}` : 'NOTHING TO DO: this run is already covered'); }
else if (cmd === 'next') console.log(nextFix(json('daily/log.json'), json('src/data/places.json'), json('src/data/pairs.json'), articles()));
else if (cmd === 'place') cards(args);
else if (cmd === 'new') {
  const l = json('src/data/places.json'), q = nextPlace(json('data/places-queue.json'), l); if (!q) console.log('THE QUEUE IS OVER');
  else { console.log(`NEW PLACE: id = ${q.place.id}, compared with ${q.rival}`); card(q.place, [], []); cards([q.rival]); const b = l.find((c) => c.id === q.rival); console.log(`\n{${q.place.id}+${q.rival}.km} straight line between them: ${show({ kind: 'dist' }, away(q.place.at, b.at))}\nTints: ${Object.keys(COLORS).join(', ')}`); }
}
else if (cmd === 'drawing') {
  const d = json('daily/place.json'), svg = readFileSync(at('daily/drawing.svg'), 'utf8').trim(), bad = await drawing(svg, d.tint), l = json('src/data/places.json'), q = nextPlace(json('data/places-queue.json'), l), six = [q.rival, ...l.filter((c) => c.region === q.place.region && c.id !== q.rival).map((c) => c.id), ...l.map((c) => c.id)];
  if (bad.length) console.log(bad.join('\n')); if (COLORS[d.tint]) { writeFileSync(at('daily/drawing.png'), await sheet(svg, d.tint, [...new Set(six)])); console.log('Now look at daily/drawing.png: yours is the large one, drawings of the site are below it.'); } if (bad.length) process.exit(1); console.log('OK: the drawing passes');
}
else if (cmd === 'pair') {
  const q = nextPair(json('data/queue.json'), json('src/data/pairs.json')); if (!q) console.log('THE QUEUE IS OVER');
  else { console.log(`NEXT COMPARISON: a = ${q.a}, b = ${q.b}`); const [a, b] = cards([q.a, q.b]); console.log(`\n{${q.a}+${q.b}.km} straight line between them: ${show({ kind: 'dist' }, away(a.at, b.at))}`); }
}
else if (cmd === 'read') { const { text: t } = await open(args[0]); console.log(`${t.length} characters`); if (args.length < 2) console.log(t.slice(0, 6000)); for (const w of args.slice(1)) { let i = -1, n = 0; while ((i = t.toLowerCase().indexOf(w.toLowerCase(), i + 1)) >= 0 && n++ < 6) console.log(`[${w}] ...${t.slice(Math.max(0, i - 160), i + 240)}...`); if (!n) console.log(`[${w}] not in the text of the page`); } }
else if (cmd === 'check' || cmd === 'register') {
  const { bad, job, log } = await check();
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
  if (cmd === 'check') console.log(`OK: ${job.kind} ${job.path}, ${job.facts} facts confirmed`);
  else {
    job.put(); const now = new Date();
    save('daily/log.json', [...log, { t: now.toISOString(), date: NY({ dateStyle: 'short' }), kind: job.kind, path: job.path, title: job.title, new: Boolean(job.new), changed: job.changed, facts: job.facts, what: job.what, ...(job.open?.length ? { open: job.open } : {}), sources: [...new Set(job.proof.map((p) => p.url))] }]);
    FILES.forEach((f) => rmSync(at(`daily/${f}`), { force: true })); writeFileSync(at('daily/images.txt'), job.images.join('\n')); console.log(job.path);
  }
}
