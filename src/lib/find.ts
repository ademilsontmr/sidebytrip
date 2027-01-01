// The filters of the comparison tool.
import { GROUPS, val, type Place } from './specs.ts';
type Option = [value: string, label: string, fits: (c: Place) => boolean];
export interface Filter { key: string; label: string; any: string; options: Option[]; }
const between = (key: string, lo: number, hi = Infinity) => (c: Place) => { const v = val(c, key) as number | null; return v != null && v >= lo && v < hi; };
export const FILTERS: Filter[] = [
  { key: 'region', label: 'Region', any: 'Any region', options: GROUPS.map((g): Option => [g, g, (c) => c.region === g]) },
  { key: 'hotel', label: 'Hotel, low season', any: 'Any amount', options: [['0', 'Under $200', between('hotelLow', 0, 200)], ['200', '$200 to $299', between('hotelLow', 200, 300)], ['300', '$300 to $399', between('hotelLow', 300, 400)], ['400', '$400 and up', between('hotelLow', 400)]] },
  { key: 'hot', label: 'Warmest month', any: 'Any temperature', options: [['0', 'Under 27 °C', between('hot', -9, 26.5)], ['27', '27 to 31 °C', between('hot', 26.5, 31.5)], ['32', '32 °C and up', between('hot', 31.5)]] },
  { key: 'cold', label: 'Coldest month, lows', any: 'Any temperature', options: [['15', '15 °C and up', between('cold', 14.5)], ['5', '5 to 14 °C', between('cold', 4.5, 14.5)], ['0', 'Under 5 °C', between('cold', -99, 4.5)]] },
  { key: 'rain', label: 'Rain a year', any: 'Any amount', options: [['0', 'Under 500 mm', between('rain', 0, 499.5)], ['500', '500 to 999 mm', between('rain', 499.5, 999.5)], ['1000', '1,000 mm and up', between('rain', 999.5)]] },
  { key: 'sites', label: 'World Heritage', any: 'Any number', options: [['2', '2 or more', between('sites', 2)], ['1', '1 site', between('sites', 1, 2)], ['0', 'None', between('sites', 0, 1)]] },
];
export type Chosen = Record<string, string>;
/** The places that fit every filter in use. An empty value means any. */
export const matches = (places: Place[], chosen: Chosen) => places.filter((c) => FILTERS.every((f) => { const o = chosen[f.key] && f.options.find(([v]) => v === chosen[f.key]); return !o || o[2](c); }));
/** How many places each option of a filter would leave, with the other filters as they are. */
export const counts = (places: Place[], chosen: Chosen, f: Filter) => { const rest = matches(places, { ...chosen, [f.key]: '' }); return f.options.map(([, , fits]) => rest.filter(fits).length); };
const by = (key: string, way: number) => (a: Place, b: Place) => { const x = val(a, key) as number | null, y = val(b, key) as number | null; return x == null ? (y == null ? 0 : 1) : y == null ? -1 : way * (x - y); };
export const SORTS: [string, string, (a: Place, b: Place) => number][] = [['name', 'Name', (a, b) => a.name.localeCompare(b.name)], ['hotel', 'Lowest hotel allowance', by('hotelLow', 1)], ['hot', 'Warmest', by('hot', -1)], ['rain', 'Least rain', by('rain', 1)], ['sites', 'Most World Heritage sites', by('sites', -1)]];
