// What a place is like in one month: the numbers of the Vacations page.
import type { Place } from './specs.ts';
/** The band we call mild: average highs from 20 to 30 °C, the same one that the tables of the site count. */
export const MILD: [number, number] = [20, 30];
/** The hotel allowance in effect on the 15th of a month (0 is January). */
export function rate(c: Place, m: number): number | null {
  if (!c.cost) return null;
  const d = `${String(m + 1).padStart(2, '0')}/15`;
  return c.cost.seasons.find(([from, to]) => (from <= to ? from <= d && d <= to : d >= from || d <= to))![2];
}
export interface Month { c: Place; hi: number | null; lo: number; rain: number | null; usd: number | null }
export const inMonth = (c: Place, m: number): Month => ({ c, hi: c.climate.hi[m], lo: c.climate.lo[m]!, rain: c.climate.rain?.[m] ?? null, usd: rate(c, m) });
/** The places of a month in three groups, each from the warmest down. A place without a record for the month goes last, apart. */
export function groups(places: Place[], m: number) {
  const l = places.map((c) => inMonth(c, m)).sort((a, b) => (b.hi ?? -99) - (a.hi ?? -99)), known = l.filter((x) => x.hi != null);
  return { mild: known.filter((x) => x.hi! >= MILD[0] && x.hi! <= MILD[1]), hot: known.filter((x) => x.hi! > MILD[1]), cool: known.filter((x) => x.hi! < MILD[0]), none: l.filter((x) => x.hi == null) };
}
