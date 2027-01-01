// Tells Bing and the other IndexNow engines which pages are new or changed.
// GitHub runs it after every push to main (.github/workflows/indexnow.yml). By hand, after a build:
//   node scripts/indexnow.mjs --since <commit>   pages whose text differs from that commit
//   node scripts/indexnow.mjs --all              every page in the sitemap
// Add --dry to list the pages without sending them.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pageHashes } from './page-hashes.mjs';
const args = process.argv.slice(2), site = 'https://sidebytrip.com', key = '8005a80021b87426c1e4519bb4764169';
const map = readFileSync(new URL('../dist/sitemap.xml', import.meta.url), 'utf8');
let paths = [...map.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, u]) => u.replace(site, ''));
if (!args.includes('--all')) {
  const since = args[args.indexOf('--since') + 1];
  if (!args.includes('--since') || !since) throw new Error('Say --since <commit> or --all');
  const old = JSON.parse(execFileSync('git', ['show', `${since}:src/data/lastmod.json`], { encoding: 'utf8' })), now = pageHashes();
  paths = paths.filter((p) => old[p]?.hash !== now[p]);
}
const urls = paths.map((p) => site + p);
console.log(urls.length ? urls.join('\n') : 'No page is new or changed.');
if (!urls.length || args.includes('--dry')) process.exit();
// Wait until this version is live everywhere we can see, or the engines would read old pages or a 404.
const get = (u) => fetch(u, { cache: 'no-store', signal: AbortSignal.timeout(15000) }).catch(() => null);
const live = async () => { const r = await get(`${site}/sitemap.xml`); if (!r?.ok || (await r.text()) !== map) return false; return (await Promise.all(urls.map(get))).every((x) => x?.status === 200); };
const end = Date.now() + 10 * 60000; let good = 0;
while (good < 2) { good = (await live()) ? good + 1 : 0; if (good < 2) { if (Date.now() > end) throw new Error('The new version did not go live in 10 minutes. Nothing was sent.'); await new Promise((r) => setTimeout(r, 10000)); } }
const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: 'sidebytrip.com', key, keyLocation: `${site}/${key}.txt`, urlList: urls }) });
console.log(`${urls.length} pages sent, answer ${r.status}`);
if (r.status !== 200 && r.status !== 202) process.exit(1);
