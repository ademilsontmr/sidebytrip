// Run after a build: gives today's date to pages whose visible text changed, and leaves the rest alone.
// The sitemap and the structured data read these dates, so they are always real.  Usage: npm run stamp
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pageHashes } from './page-hashes.mjs';
const file = new URL('../src/data/lastmod.json', import.meta.url).pathname;
const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}, today = process.argv[2] ?? new Date().toLocaleDateString('sv');
const next = {}; let changed = 0;
for (const [path, hash] of Object.entries(pageHashes())) next[path] = old[path]?.hash === hash ? old[path] : (changed++, { hash, date: today });
writeFileSync(file, JSON.stringify(next, null, 1) + '\n');
console.log(`${changed} pages dated ${today}`);
