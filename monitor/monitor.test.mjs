import test from 'node:test';
import assert from 'node:assert/strict';
import { day, start, today, nextRun, run } from './src/core.js';
import { panel } from './src/panel.js';
import worker, { allowed } from './src/index.js';
const T = (s) => Date.parse(s);
const item = (t, kind = 'pair', o = {}) => ({ t, kind, path: '/compare/a-vs-b/', title: '<b>A</b>', new: kind !== 'fix', changed: true, facts: 21, what: ['Texto <i>2'], sources: ['https://www.nps.gov/x'], ...o });
const status = (o = {}) => ({ built: '2027-01-05T11:00:00Z', sections: { destinos: 50, comparacoes: 24, news: 5, guias: 6 }, events: [{ t: '2027-01-05T11:30:00Z', new: true, n: 1, pages: [['/compare/a-vs-b/', '<b>A</b>']] }], diario: [], ...o });
const memory = () => { const kv = { state: null, get: async () => kv.state, put: async (_, v) => { kv.state = JSON.parse(v); } }; return kv; };
const site = (o = {}) => async (u) => o.down ? new Response('x', { status: 500 }) : u.includes('status.json') ? Response.json(status(o)) : new Response(u.endsWith('.xml') ? '<urlset>' : 'SideByTrip');
test('hours and days of New York in both seasons', () => {
  assert.equal(start(T('2027-01-05T09:00:00Z')), T('2027-01-05T11:00:00Z')); assert.equal(start(T('2027-07-01T09:00:00Z')), T('2027-07-01T10:00:00Z'));
  assert.equal(day(T('2027-01-06T04:30:00Z')), '2027-01-05'); assert.equal(day(T('2027-01-06T05:30:00Z')), '2027-01-06');
});
test('state of the five publications', () => {
  const s = (t, d = []) => today(d, T(t)).map((x) => x.state).join();
  assert.equal(s('2027-01-05T10:00:00Z'), 'waiting,waiting,waiting,waiting,waiting');
  assert.equal(s('2027-01-05T12:10:00Z', [item('2027-01-05T11:20:00Z')]), 'published,writing,waiting,waiting,waiting');
  assert.equal(s('2027-01-05T16:40:00Z', ['pair', 'place', 'guide', 'fix'].map((k) => item('2027-01-05T15:30:00Z', k))), 'published,published,late,published,published');
  assert.equal(s('2026-12-31T22:00:00Z', [item('2026-12-31T21:27:00Z')]), 'published,waiting,waiting,waiting,waiting');
  assert.equal(nextRun(T('2027-01-05T15:10:00Z')), T('2027-01-06T11:00:00Z'));
});
test('a check records errors', async () => { const kv = memory(); assert.ok((await run({ kv, site: 'https://x.test', fetcher: site({ down: true }) })).log.errors.length >= 3); assert.equal((await run({ kv, site: 'https://x.test', fetcher: site() })).log.errors.length, 0); assert.equal(kv.state.runs.length, 2); });
test('the panel escapes text and works without data', () => {
  const base = { t: T('2027-01-05T16:00:00Z'), site: 'https://x.test' }, d = [item('2027-01-05T15:20:00Z', 'fix'), item('2027-01-05T12:20:00Z', 'place'), item('2027-01-05T11:20:00Z')];
  const html = panel({ ...base, S: { runs: [{ t: base.t - 6e5, kind: 'hora', errors: [], action: 'Site no ar' }] }, status: status({ diario: d }) });
  assert.ok(!html.includes('<b>A</b>') && !html.includes('<i>2') && html.includes('3 de 5') && html.includes('>63<'));
  assert.ok(panel({ ...base, S: { runs: [] }, status: status({ diario: [item('2027-01-05T15:20:00Z', 'fix', { changed: false, what: [], open: ['Nível do aviso'] })] }) }).includes('Rever: Nível do aviso'));
  assert.ok(panel({ ...base, S: { runs: [] }, status: null, error: 'HTTP 500' }).includes('Não consegui ler o site'));
});
test('only the user admin with the password opens it', async () => {
  const ask = (p, u = 'admin') => new Request('https://p.test/', p ? { headers: { authorization: `Basic ${btoa(`${u}:${p}`)}` } } : {});
  assert.equal(await allowed(ask('twelve-chars-ok'), 'twelve-chars-ok'), true);
  assert.equal(await allowed(ask('twelve-chars-ok', 'root'), 'twelve-chars-ok'), false);
  assert.equal(await allowed(ask('wrong'), 'twelve-chars-ok'), false);
  assert.equal((await worker.fetch(ask(), { ADMIN_PASSWORD: 'twelve-chars-ok' })).status, 401);
  assert.equal((await worker.fetch(ask(), {})).status, 503);
});
