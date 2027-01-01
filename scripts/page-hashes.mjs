// Menus and lists of other places are left out: a new place in them does not make the page updated.
// A short fingerprint of the visible text of every built page: { '/path/': 'hash' }.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
const dist = new URL('../dist/', import.meta.url).pathname;
export const pageHashes = () => Object.fromEntries(readdirSync(dist, { recursive: true }).filter((f) => f.endsWith('index.html')).sort().map((f) => {
  const text = readFileSync(dist + f, 'utf8').match(/<main.*?<\/main>/s)[0].replaceAll('\u00a0', ' ').replace(/<span class="by-word.*?<\/span>/gs, '').replace(/<aside class="more-reads.*?<\/aside>/gs, '').replace(/<p class="all-make.*?<\/p>/gs, '').replace(/<p class="checked.*?<\/p>/gs, '').replace(/<select.*?<\/select>/gs, '').replace(/<section class="block"><h2>Compare the .*?<\/section>/gs, '').replace(/<section class="block"><h2>(?:Among the \d+ places|More comparisons|[^<]* side by side)<\/h2>.*?<\/section>/gs, '').replace(/<(script|style).*?<\/\1>/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  return [`/${f.replace('index.html', '')}`, createHash('sha256').update(text).digest('hex').slice(0, 12)];
}));
