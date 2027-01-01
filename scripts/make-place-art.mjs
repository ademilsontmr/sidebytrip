// Draws the flat pictures of the places: public/place/<id>.svg, 600 by 400, with no background. The page gives the color behind, from src/lib/tints.ts.
import { mkdirSync, writeFileSync } from 'node:fs';
import { restart } from './place-art/kit.mjs';
import { TINTS } from '../src/lib/tints.ts';
const out = new URL('../public/place/', import.meta.url), only = process.argv.slice(2); mkdirSync(out, { recursive: true }); restart();
const art = Object.assign({}, ...(await Promise.all(['europe-1', 'europe-2', 'asia', 'americas', 'south'].map((f) => import(`./place-art/${f}.mjs`).catch((e) => { if (e.code === 'ERR_MODULE_NOT_FOUND') return { art: {} }; throw e; })))).map((m) => m.art));
/** A piece drawn more than three times is written once and placed again with <use>, so a wall of windows stays small. */
const pack = (d) => {
  const re = /<g transform="([^"]+)">((?:(?!<\/?g|<clipPath).)+)<\/g>/g, count = {}; for (const [, , x] of d.matchAll(re)) count[x] = (count[x] ?? 0) + 1;
  const many = Object.keys(count).filter((x) => count[x] > 3), defs = many.map((x, i) => `<g id="u${i}">${x}</g>`).join('');
  return (defs && `<defs>${defs}</defs>`) + d.replace(re, (all, t, x) => (count[x] > 3 ? `<use href="#u${many.indexOf(x)}" transform="${t}"/>` : all));
};
for (const [id, d] of Object.entries(art)) { if (only.length && !only.includes(id)) continue; if (!TINTS[id]) console.log(`${id}: no color behind it`); writeFileSync(new URL(`${id}.svg`, out), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" width="600" height="400">${pack(d)}</svg>\n`); }
console.log(`${Object.keys(art).length} drawings`);
