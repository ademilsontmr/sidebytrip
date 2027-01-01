import raw from '../data/places.json';
import pairsRaw from '../data/pairs.json';
import aboutRaw from '../data/about.json';
import { GROUPS, name, type Place } from './specs.ts';
export { GROUPS };
export const places = raw as unknown as Place[];
export const byId = (id: string) => { const c = places.find((x) => x.id === id); if (!c) throw new Error(`Unknown place: ${id}`); return c; };
/** A comparison: two places, and what the numbers mean. Numbers in the text are written as {paris.hot} and come from the data. */
export interface Pair { a: string; b: string; text: [string, string][]; }
// Pages show the first ones first.
export const pairs = pairsRaw as unknown as Pair[];
/** The text of a place's own page. */
export const about = aboutRaw as unknown as Record<string, [string, string][]>;
export const slug = (p: Pick<Pair, 'a' | 'b'>) => `${p.a}-vs-${p.b}`;
export const title = (p: Pick<Pair, 'a' | 'b'>) => `${name(byId(p.a))} vs ${name(byId(p.b))}`;
export interface Type { path: string; name: string; short: string; group: string; icon: string; title: string; h1: string; intro: string; }
export const TYPES: Type[] = [
  { path: '/europe/', name: 'Europe', short: 'Europe', group: 'Europe', icon: 'europe', title: 'Compare European Cities: Costs, Weather and Sights', h1: 'Compare places in Europe', intro: 'Capitals, canal cities and Greek islands. Summer days are long in the north, and the south is dry when it is hottest.' },
  { path: '/asia/', name: 'Asia', short: 'Asia', group: 'Asia', icon: 'asia', title: 'Compare Places in Asia: Costs, Weather and Airports', h1: 'Compare places in Asia', intro: 'From Seoul, with freezing winters, to Singapore, where every month feels alike. Much of the rain comes in one season.' },
  { path: '/united-states/', name: 'United States', short: 'US', group: 'United States', icon: 'us', title: 'Compare US Cities and Islands: Costs and Weather', h1: 'Compare places in the United States', intro: 'Six cities and two Hawaiian islands. US hotel allowances change with the season in most of these cities.' },
  { path: '/latin-america/', name: 'Latin America', short: 'Latin America', group: 'Latin America', icon: 'latin', title: 'Compare Latin America Trips: Beaches, Cities, Costs', h1: 'Compare places in Latin America', intro: 'Two Caribbean resort areas and two large cities of the Southern Hemisphere, where summer starts in December.' },
  { path: '/middle-east-and-africa/', name: 'Middle East and Africa', short: 'Middle East', group: 'Middle East and Africa', icon: 'africa', title: 'Compare Dubai, Abu Dhabi, Cairo and Marrakech', h1: 'Compare places in the Middle East and Africa', intro: 'Four cities at the edge of a desert. Rain is rare, and summer highs are the steepest on this site.' },
  { path: '/oceania/', name: 'Oceania', short: 'Oceania', group: 'Oceania', icon: 'australia', title: 'Compare Sydney and Melbourne: Costs and Weather', h1: 'Compare places in Oceania', intro: 'The two largest cities of Australia. Seasons run opposite to the US, so January is high summer.' },
];
export const typeOf = (c: Place) => TYPES.find((t) => t.group === c.region)!;
/** Keeps names with a hyphen on one line where it matters. */
export const unbroken = (t: string) => t.replace(/[\w]+-[\w]+/g, '<span class="nw">$&</span>');
/** The pairs that take turns at the top of the home page. */
export const HERO = pairs.map((p) => [byId(p.a), byId(p.b)] as [Place, Place]).slice(0, 12);
