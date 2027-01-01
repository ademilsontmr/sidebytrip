// Decisions of the monitor, free of Cloudflare specifics so they can be tested anywhere (monitor/monitor.test.mjs).
const MIN = 6e4, H = 60 * MIN;
export const KEEP = 60;
export const HOUR = 6; // New York, as in the scheduled task: the first publication; the others come one hour apart
export const LATE = 90 * MIN; // writing, checks and publishing take less than this
/** The first day of the routine. Before it nothing was expected. */
export const SINCE = '2027-01-02';
/** The publications of a day, in the order of their hours (scripts/daily.mjs). */
export const PLAN = [['pair', 'Comparação nova 1'], ['pair', 'Comparação nova 2'], ['news', 'Notícia'], ['guide', 'Guia'], ['fix', 'Correção']];

const NY_DAY = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York', dateStyle: 'short' });
/** Day in New York. The five publications of a day stay in one day at any hour. */
export const day = (t) => NY_DAY.format(t);
const NY_HOUR = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' });
/** HOUR o'clock in New York on a date, in standard or daylight saving time. */
const at = (date) => { const x = Date.parse(`${date}T${String(HOUR + 5).padStart(2, '0')}:00:00Z`); return x - (Number(NY_HOUR.format(x)) - HOUR) * H; };
/** The moment the robot starts on the day of t. */
export const start = (t) => at(day(t));

/** Today's five publications: published, waiting, writing (its hour has come) or late. A last run, one hour after the fifth, makes up for one that failed. */
export function today(diario, t) {
  const done = diario.filter((a) => day(Date.parse(a.t)) === day(t)).sort((a, b) => Date.parse(a.t) - Date.parse(b.t)), s = start(t);
  return PLAN.map(([kind, name], i) => {
    const k = done.findIndex((a) => a.kind === kind), article = k < 0 ? null : done.splice(k, 1)[0], begins = s + i * H;
    return { kind, name, start: begins, article, state: article ? 'published' : t < begins || day(t) < SINCE ? 'waiting' : t < begins + LATE ? 'writing' : 'late' };
  });
}
/** The next hour with a publication still to come; tomorrow when there is none left today. */
export function nextRun(t, diario = []) { return today(diario, t).find((x) => !x.article && x.start > t)?.start ?? start(start(t) + 24 * H); }

/** One check: is the site online and does its newest page open? */
export async function run({ kv, site, t = Date.now(), fetcher = fetch, kind = 'hora' }) {
  const S = (await kv.get('state', 'json')) ?? { runs: [] };
  const log = { t, kind, errors: [], action: 'Site no ar' };
  let status = null;
  const open = async (path) => { const r = await fetcher(site + path, { cf: { cacheTtl: 0 } }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r; };
  const attempt = async (name, f) => { try { await f(); } catch (e) { log.errors.push(`${name}: ${e.message}`); } };
  await Promise.all([
    attempt('Página inicial', async () => { if (!(await (await open('/')).text()).includes('SideByTrip')) throw new Error('conteúdo inesperado'); }),
    attempt('Mapa do site', async () => { if (!(await (await open('/sitemap.xml')).text()).includes('<urlset')) throw new Error('conteúdo inesperado'); }),
    attempt('Dados do site', async () => { status = await (await open(`/status.json?t=${t}`)).json(); }),
  ]);
  const newest = status?.diario[0];
  if (newest) await attempt(newest.title, async () => { await (await open(newest.path)).body?.cancel?.(); });
  if (log.errors.length) log.action = 'Encontrou problemas';
  S.runs = [log, ...S.runs].slice(0, KEEP); await kv.put('state', JSON.stringify(S));
  return { state: S, log, status };
}
