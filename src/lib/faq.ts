// Questions and answers of a comparison, written from the numbers of its two places. A question is left out when a number is missing.
import { ahead, and, away, hotel, MONTHS, maxAt, name, rowOf, show, spell, text, val, type Place } from './specs.ts';
const num = (c: Place, k: string) => val(c, k) as number, t = (c: Place, k: string) => `${text(rowOf(k), c)} (${spell(text(rowOf(k), c, false)!)})`;
export function faq(a: Place, b: Place): [string, string][] {
  const out: [string, string][] = [], A = name(a), B = name(b), order = (k: string) => (num(a, k) >= num(b, k) ? [a, b] : [b, a]);
  if (a.cost && b.cost) {
    const [x, y] = order('hotelHigh'), even = hotel(a) === hotel(b);
    out.push([`Which costs more, ${A} or ${B}?`, `${even ? `The US government allows the same for a hotel night in both, ${hotel(a)}.` : `The US government allows its travelers up to ${hotel(x)} for a hotel night in ${name(x)} and ${hotel(y)} in ${name(y)}.`} For meals it allows ${t(a, 'meals').split(' ')[0]} a day in ${A} and ${t(b, 'meals').split(' ')[0]} in ${B}. These are ceilings for work trips, measured the same way in both places, and not the price of a given hotel.`]);
  }
  const [h, l] = order('hot'), same = text(rowOf('hot'), a) === text(rowOf('hot'), b), [w, c] = order('cold');
  out.push([`Which is warmer, ${A} or ${B}?`, `${same ? `Their warmest months match, with average highs of ${t(a, 'hot')}.` : `${name(h)} has the warmer peak: average highs reach ${t(h, 'hot')} in ${MONTHS[maxAt(h.climate.hi)]}, against ${t(l, 'hot')} in ${name(l)}.`} ${text(rowOf('cold'), a) === text(rowOf('cold'), b) ? `Lows in the coldest month also match, at ${t(a, 'cold')}.` : `In the coldest month, lows average ${t(w, 'cold')} in ${name(w)} and ${t(c, 'cold')} in ${name(c)}.`}`]);
  if (a.climate.rain && b.climate.rain) {
    const [x, y] = order('rain');
    out.push([`Does it rain more in ${A} or in ${B}?`, `${name(x)} gets more, ${t(x, 'rain')} in an average year, against ${t(y, 'rain')} in ${name(y)}. The wettest month is ${MONTHS[maxAt(x.climate.rain!)]} in ${name(x)} and ${MONTHS[maxAt(y.climate.rain!)]} in ${name(y)}.`]);
  }
  const km = away(a.at, b.at), [win, sum] = ahead(b.tz, a.tz), d = (n: number) => (n === 0 ? 'the same time' : `${Math.abs(n)} ${Math.abs(n) === 1 ? 'hour' : 'hours'} ${n > 0 ? 'later' : 'earlier'} than in ${A}`);
  out.push([`How far is ${A} from ${B}?`, `${show({ kind: 'dist' }, km)} (${show({ kind: 'dist' }, km, false)}) in a straight line from center to center. The trip by road, rail or sea is longer. ${win === 0 && sum === 0 ? 'The clocks show the same time.' : win === sum ? `In ${B} it is ${d(win)}.` : `In ${B} it is ${d(win)} in January and ${d(sum)} in July.`}`]);
  const [far, near] = order('airkm'), port = (c: Place) => `${c.airport.name.replace(/\s*[–—]\s*/g, ' ')} (${c.airport.code})`;
  if (text(rowOf('airkm'), a) !== text(rowOf('airkm'), b)) out.push([`Is the airport closer to the center in ${A} or in ${B}?`, `In ${name(near)}. ${port(near)} is ${t(near, 'airkm')} from the center in a straight line, and ${port(far)} is ${t(far, 'airkm')} from the center of ${name(far)}. The road is longer.`]);
  const list = (c: Place) => (c.heritage.length ? `${c.heritage.length} in or near ${name(c)}: ${and(c.heritage.slice(0, 4).map((x) => x.name.replace(/[“”"]/g, '').replace(/\s*[–—]\s*/g, ': ')))}${c.heritage.length > 4 ? ` and ${c.heritage.length - 4} more` : ''}.` : `None within 25 km (15 miles) of the center of ${name(c)}.`);
  if (a.heritage.length + b.heritage.length) out.push([`How many World Heritage sites do ${A} and ${B} have?`, `${list(a)} ${list(b)}`]);
  const plug = a.plugs === b.plugs && a.volts === b.volts;
  if (a.country !== b.country) out.push([`Do ${A} and ${B} use the same money and plugs?`, `${a.code === b.code ? `Both use the ${a.code === 'USD' ? 'US dollar' : a.currency.toLowerCase()}.` : `No. ${A} uses the ${a.currency} (${a.code}) and ${B} the ${b.currency} (${b.code}).`} ${plug ? `Plugs match: type ${a.plugs} at ${a.volts} volts.` : `Plugs are type ${a.plugs} at ${a.volts} volts in ${A}, and type ${b.plugs} at ${b.volts} volts in ${B}.`}`]);
  return out;
}
