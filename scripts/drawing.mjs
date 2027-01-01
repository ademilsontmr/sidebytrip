// Checks a new drawing (daily/drawing.svg) and shows it beside drawings of the site, so that all of them look like one family.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { TINTS } from '../src/lib/tints.ts';
const root = new URL('..', import.meta.url).pathname;
/** The pale colors that go behind a drawing, by name. */
export const COLORS = Object.fromEntries([...readFileSync(`${root}src/lib/tints.ts`, 'utf8').matchAll(/(\w+) = '(#[\da-f]{6})'/g)].map((m) => [m[1], m[2]]));
const TAGS = ['svg', 'g', 'path', 'ellipse', 'circle', 'rect', 'polygon', 'defs', 'clipPath', 'use'];
const ATTRS = ['xmlns', 'viewBox', 'width', 'height', 'd', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'transform', 'id', 'clip-path', 'href', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'points', 'fill-rule', 'clip-rule'];
const HEAD = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" width="600" height="400">';
/** What is wrong with the drawing. Only flat shapes may be in it: no script, no text, no picture, no address. */
export async function drawing(svg, tint) {
  const bad = [], s = svg.trim();
  if (!COLORS[tint]) bad.push(`tint: one of ${Object.keys(COLORS).join(', ')}`);
  if (!s.startsWith(HEAD) || !s.endsWith('</svg>')) bad.push(`drawing: it starts with ${HEAD}`);
  if (s.length > 30000) bad.push(`drawing: ${s.length} characters, up to 30000`);
  if (s.replace(/<[^<>]*>/g, '').trim() || /<[!?]|&/.test(s)) bad.push('drawing: only shapes, without text, comments or entities');
  for (const [, tag, rest] of s.matchAll(/<\/?([\w:-]+)([^>]*)>/g)) {
    if (!TAGS.includes(tag)) bad.push(`drawing: <${tag}> is not allowed`);
    if (rest.replace(/\s[\w:-]+="[^"]*"/g, '').replace('/', '').trim()) bad.push(`drawing: attributes of <${tag}> need double quotes`);
    for (const [, k, v] of rest.matchAll(/\s([\w:-]+)="([^"]*)"/g)) { if (!ATTRS.includes(k)) bad.push(`drawing: ${k} is not allowed`); if ((k === 'href' && !/^#[\w-]+$/.test(v)) || (/url\(/.test(v) && !/^url\(#[\w-]+\)$/.test(v)) || (k !== 'xmlns' && /:/.test(v))) bad.push(`drawing: ${k}="${v}" is not allowed`); }
  }
  if (!s.includes('fill="#0b2d5b" opacity=".13"') && !/<rect[^>]* rx="/.test(s)) bad.push('drawing: it floats. The others stand on a soft shadow or on a strip of land or water (ground() and base() of the kit)');
  if (new Set([...s.matchAll(/(?:fill|stroke)="(#[\da-f]{3,6})"/gi)].map((m) => m[1].toLowerCase())).size < 5) bad.push('drawing: fewer than 5 colors. The others have a light and a dark tone and some detail');
  if (bad.length) return [...new Set(bad)];
  let px; try { px = await sharp(Buffer.from(s)).resize(300, 200).ensureAlpha().raw().toBuffer(); } catch (e) { return [`drawing: it does not open (${e.message})`]; }
  const [tr, tg, tb] = [1, 3, 5].map((i) => parseInt(COLORS[tint].slice(i, i + 2), 16)); let n = 0, near = 0, x0 = 300, x1 = 0, y0 = 200, y1 = 0;
  for (let i = 0; i < 60000; i++) { if (px[i * 4 + 3] < 128) continue; const x = i % 300, y = Math.floor(i / 300); n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); if (Math.hypot(px[i * 4] - tr, px[i * 4 + 1] - tg, px[i * 4 + 2] - tb) < 36) near++; }
  const share = n / 60000, off = Math.abs((x0 + x1) / 2 - 150);
  if (share < LIMITS.least || share > LIMITS.most) bad.push(`drawing: it fills ${Math.round(share * 100)}% of the picture, and the others between ${LIMITS.least * 100}% and ${LIMITS.most * 100}%`);
  if (n && (x0 < 8 || x1 > 291 || y0 < 4 || y1 > 197)) bad.push('drawing: it touches the edge or is cut by it. Keep it between x 20 and 580 and y 14 and 386');
  if (n && off > LIMITS.off) bad.push('drawing: it is not in the middle');
  if (n && near / n > LIMITS.near) bad.push(`drawing: ${Math.round((near / n) * 100)}% of it has almost the color behind it. Choose another tint`);
  return bad;
}
export const LIMITS = { least: 0.1, most: 0.7, off: 40, near: 0.75 };
/** One PNG: the new drawing large, and six of the site below it. */
export async function sheet(svg, tint, others) {
  const tile = (s, color, w) => sharp(Buffer.from(s), { density: 144 }).resize(w, Math.round(w / 1.5)).flatten({ background: color }).png().toBuffer();
  const small = await Promise.all(others.slice(0, 6).map((id) => tile(readFileSync(`${root}public/place/${id}.svg`), TINTS[id], 290)));
  return sharp({ create: { width: 900, height: 1010, channels: 3, background: '#fff' } }).composite([{ input: await tile(svg, COLORS[tint], 880), left: 10, top: 10 }, ...small.map((input, i) => ({ input, left: 10 + (i % 3) * 295, top: 606 + Math.floor(i / 3) * 199 }))]).png().toBuffer();
}
