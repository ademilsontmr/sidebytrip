// The tools every drawing shares. One style: flat colors, a darker tone for the shade, a lighter one for the light, no gradients, no outlines.
export const r1 = (n) => +n.toFixed(1);
/** The same "random" numbers on every run, so a picture only changes when its drawing does. */
export const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const ground = (cx, cy, rx, ry = 13) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#0b2d5b" opacity=".13"/>`;
export const line = (d, color, w, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more}/>`;
export const fill = (d, color, more = '') => `<path d="${d}" fill="${color}"${more}/>`;
export const clip = (id, d, inside) => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inside}</g>`;
export const g = (move, inside) => `<g transform="${move}">${inside}</g>`;
export const oval = (cx, cy, rx, ry = rx) => `M${r1(cx - rx)} ${r1(cy)}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
let n = 0; const id = () => `k${n++}`; export const restart = () => { n = 0; };
/** A shape lit from the left: the dark tone stays on the right edge. */
export const solid = (d, light, dark, dx = -22, dy = -8, inside = '') => fill(d, dark) + clip(id(), d, fill(d, light, ` transform="translate(${dx} ${dy})"`) + inside);
export const within = (d, inside) => clip(id(), d, inside);
/** A leaf from 0,0 to the right, two tones. */
export const leaf = (len, wide, light = '#4fa553', dark = '#3a8a45') => fill(`M0 0C${r1(len * .25)} ${-wide} ${r1(len * .75)} ${-wide} ${len} 0C${r1(len * .75)} ${wide} ${r1(len * .25)} ${wide} 0 0Z`, light) + fill(`M0 0L${len} 0C${r1(len * .75)} ${wide} ${r1(len * .25)} ${wide} 0 0Z`, dark);
/** A closed soft line through the points. */
export const soft = (p) => { const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = m(p.at(-1), p[0]); return `M${s.map(r1).join(' ')}` + p.map((q, i) => { const e = m(q, p[(i + 1) % p.length]); return `Q${q.map(r1).join(' ')} ${e.map(r1).join(' ')}`; }).join('') + 'Z'; };
// --- Buildings. The light comes from the left, so the right side is always the darker one.
export const R = (x, y, w, h, c, rx = 0) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}"${rx ? ` rx="${rx}"` : ''} fill="${c}"/>`;
/** A wall with its right side in the shade. */
export const B = (x, y, w, h, light, dark, k = .32) => R(x, y, w, h, light) + R(x + w * (1 - k), y, w * k, h, dark);
/** A shape from its corners. */
export const P = (pts, c) => `<polygon points="${pts.map(r1).join(' ')}" fill="${c}"/>`;
/** A pointed roof or spire in two tones, standing on y. */
export const S = (cx, y, w, h, light, dark) => P([cx - w / 2, y, cx, y - h, cx + w / 2, y], light) + P([cx, y, cx, y - h, cx + w / 2, y], dark);
export const C = (cx, cy, r, c) => `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="${c}"/>`;
/** Rows of windows. */
export const W = (x, y, cols, rows, dx, dy, w, h, c, rx = 0) => `<path d="${Array.from({ length: rows }, (_, j) => Array.from({ length: cols }, (_, i) => `M${r1(x + i * dx)} ${r1(y + j * dy)}h${w}v${h}h${-w}z`).join('')).join('')}" fill="${c}"/>`;
/** An opening with a round top: x is its left side and y the floor. */
export const A = (x, y, w, h, c) => fill(`M${r1(x)} ${r1(y)}V${r1(y - h + w / 2)}a${r1(w / 2)} ${r1(w / 2)} 0 0 1 ${r1(w)} 0V${r1(y)}Z`, c);
/** A row of them. */
export const AA = (x, y, n, dx, w, h, c) => Array.from({ length: n }, (_, i) => A(x + i * dx, y, w, h, c)).join('');
/** Half a dome, standing on y, lit from the left. */
export const D = (cx, y, rx, ry, light, dark) => fill(`M${r1(cx - rx)} ${y}A${rx} ${ry} 0 0 1 ${r1(cx + rx)} ${y}Z`, light) + fill(`M${r1(cx + rx * .25)} ${y}Q${r1(cx + rx * .45)} ${r1(y - ry * .6)} ${cx} ${r1(y - ry)}A${rx} ${ry} 0 0 1 ${r1(cx + rx)} ${y}Z`, dark);
/** A palm: the foot of the trunk at x, y. */
export const palm = (x, y, h, lean = 20, s = 1, leafL = '#3fa060', leafD = '#2c7d49') => { const tx = x + lean, ty = y - h, f = (a, l, c) => g(`translate(${r1(tx)} ${r1(ty)}) rotate(${a})`, fill(`M0 0Q${r1(l * .45)} ${r1(-l * .38)} ${r1(l)} ${r1(l * .12)}Q${r1(l * .5)} ${r1(-l * .1)} 0 0Z`, c)); return fill(`M${x - 6 * s} ${y}Q${r1(x - 2 * s)} ${r1(y - h * .5)} ${r1(tx - 3 * s)} ${ty}L${r1(tx + 3 * s)} ${ty}Q${r1(x + 7 * s)} ${r1(y - h * .5)} ${x + 7 * s} ${y}Z`, '#b98352') + [[200, 62], [165, 66], [-20, 66], [15, 62]].map(([a, l]) => a > 90 ? g(`translate(${r1(tx)} ${r1(ty)}) scale(-1 1)`, g(`rotate(${180 - a})`, fill(`M0 0Q${r1(l * s * .45)} ${r1(-l * s * .38)} ${r1(l * s)} ${r1(l * s * .12)}Q${r1(l * s * .5)} ${r1(-l * s * .1)} 0 0Z`, leafL))) : f(a, l * s, leafD)).join('') + g(`translate(${r1(tx)} ${r1(ty)}) scale(-1 1)`, g('rotate(42)', fill(`M0 0Q${r1(24 * s)} ${r1(-18 * s)} ${r1(54 * s)} ${r1(8 * s)}Q${r1(26 * s)} ${r1(-4 * s)} 0 0Z`, leafD))) + f(45, 54 * s, leafL) + f(-70, 50 * s, leafL) + C(tx - 4 * s, ty + 4 * s, 4.5 * s, '#8a5a34') + C(tx + 5 * s, ty + 5 * s, 4.5 * s, '#704726'); };
/** A round tree with its trunk. */
export const tree = (x, y, r, l = '#5fb06a', d = '#3f8e51') => R(x - 3, y - r * 1.1, 6, r * 1.1, '#8a5f3c') + C(x, y - r * 1.7, r, d) + C(x - r * .18, y - r * 1.82, r * .8, l);
export const cloud = (x, y, s = 1, c = '#fff') => g(`translate(${x} ${y}) scale(${s})`, fill('M-40 10a14 14 0 0 1 4-27a22 22 0 0 1 41-6a17 17 0 0 1 28 11a12 12 0 0 1 3 22Z', c));
export const wave = (x, y, w, c, t = 5) => line(`M${x} ${y}q${w / 8} -7 ${w / 4} 0t${w / 4} 0t${w / 4} 0t${w / 4} 0`, c, t);
/** The strip of land or water under a scene, with round ends. */
export const base = (x, y, w, h, c) => R(x, y, w, h, c, h / 2);
/** The same thing at several places. */
export const at = (l, f) => l.map((x, i) => f(x, i)).join('');
