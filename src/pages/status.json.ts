// Read by the general panel: what the daily routine did and the size of the site.
import log from '../../daily/log.json';
import { pairs, places } from '../lib/data.ts';
import { list } from '../lib/articles.ts';
interface Entry { t: string; date: string; kind: string; path: string; title: string; new: boolean; changed: boolean; facts: number; what: string[]; open?: string[]; sources: string[]; }
const last = [...(log as Entry[])].reverse(), built = new Date().toISOString();
const news = (await list('news')).length, guides = (await list('guides')).length;
export const GET = () => new Response(JSON.stringify({
  built, t: built, sections: { destinos: places.length, comparacoes: pairs.length, news, guias: guides },
  checked: last.find((x) => x.kind === 'fix')?.t ?? null,
  events: last.slice(0, 80).filter((x) => x.changed).map((x) => ({ t: x.t, new: x.new, n: 1, pages: [[x.path, x.title]] })),
  diario: last.slice(0, 80),
}), { headers: { 'Content-Type': 'application/json' } });
