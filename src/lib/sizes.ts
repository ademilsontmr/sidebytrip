// The sizes inside the text of a sight, in metric units with the US ones ready for the switch.
import { dual } from './specs.ts';
const UNITS: [string, string, number][] = [['square meters', 'sq ft', 10.7639], ['square km', 'sq mi', 0.386102], ['hectares', 'acres', 2.47105], ['km', 'mi', 0.621371], ['cm', 'in', 0.393701], ['m', 'ft', 3.28084]];
const N = '\\d+(?:,\\d{3})*(?:\\.\\d+)?', RE = new RegExp(`(${N}(?:, ${N})*(?:(?: and | by | to |-)${N})?)[ -](${UNITS.map((u) => u[0]).join('|')})\\b`, 'g');
const turn = (n: string, by: number) => { const v = Number(n.replaceAll(',', '')) * by; return (v >= 1000 ? Number(v.toPrecision(3)) : v < 20 ? Number(v.toFixed(1)) : Math.round(v)).toLocaleString('en-US'); };
/** Every size in a text: "98 m" becomes "98 m" and "322 ft", and the switch shows one of them. */
export const found = (t: string) => [...t.matchAll(RE)].map(([all, n, u]) => { const [, us, by] = UNITS.find((x) => x[0] === u)!; return [all, `${n.replace(new RegExp(N, 'g'), (x) => turn(x, by))} ${us}`]; });
export const sizes = (t: string) => { let out = '', rest = t; for (const [m, us] of found(t)) { const i = rest.indexOf(m); out += esc(rest.slice(0, i)) + dual(us, m); rest = rest.slice(i + m.length); } return out + esc(rest); };
const esc = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
