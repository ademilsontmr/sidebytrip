// Opens a source the same way for the writer and for the robot that checks it, so a quote found by one is found by the other.
import { extractText, getDocumentProxy } from 'unpdf';
const UA = 'Mozilla/5.0 (compatible; SideByTripBot/1.0; +https://sidebytrip.com/methodology/)';
const NAMED = { nbsp: ' ', deg: '°', euro: '€', pound: '£', yen: '¥', eacute: 'é', egrave: 'è', agrave: 'à', oacute: 'ó', ntilde: 'ñ', hellip: '...', amp: '&', lt: '<', gt: '>', quot: '"', plus: '+', apos: "'", ndash: '-', mdash: '-', rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', reg: '', trade: '', copy: '', frac12: '1/2', frac14: '1/4', frac34: '3/4' };
/** Plain text on one line, with simple quotes and dashes and no trademark signs. */
export const plain = (s) => String(s).replace(/&#x([\da-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&(\w+);/g, (m, k) => NAMED[k] ?? m)
  .replace(/[\u2018\u2019\u2032]/g, "'").replace(/[\u201c\u201d\u2033]/g, '"').replace(/[\u2010-\u2015\u2212]/g, '-').replace(/[\u00ae\u2122\u00a9\u200b]/g, '').replace(/\s+/g, ' ').trim();
const kept = new Map();
/** { text, raw } of a page or a PDF. Throws when the site does not open it to robots: use another source then. */
export function open(url) {
  if (!kept.has(url)) kept.set(url, (async () => {
    if (!/^https:\/\//.test(url)) throw new Error('needs an https address');
    if (/(^|\.)ecfr\.gov$/.test(new URL(url).hostname)) throw new Error('it does not open on GitHub; use the same section at govinfo.gov, see docs/daily.md');
    let r, error;
    for (const wait of [0, 3000]) { await new Promise((ok) => setTimeout(ok, wait)); try { r = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html,application/pdf,*/*' }, signal: AbortSignal.timeout(40000) }); if (r.ok) break; error = `answers ${r.status}`; } catch (e) { r = null; error = e.cause?.code ?? e.message; } }
    if (!r?.ok) throw new Error(error);
    if (/pdf/.test(r.headers.get('content-type') ?? '') || /\.pdf($|\?)/i.test(url)) { const { text } = await extractText(await getDocumentProxy(new Uint8Array(await r.arrayBuffer())), { mergePages: true }); return { text: plain(text), raw: '' }; }
    const raw = await r.text();
    return { raw, text: plain(raw.replace(/<!--.*?-->/gs, ' ').replace(/<(script|style|noscript|svg)\b.*?<\/\1>/gs, ' ').replace(/<[^>]+>/g, ' ')) };
  })());
  return kept.get(url);
}
/** A government, a city or an international body that publishes its own rules. */
export const official = (url) => { const u = new URL(url), h = u.hostname; return u.protocol === 'https:' && /(^|\.)(gov|mil)(\.[a-z]{2})?$|\.(go|gob|gouv|gub|govt|admin|gv|gc)\.[a-z]{2}$|(^|\.)(europa\.eu|unesco\.org|canada\.ca|gov\.ie|government\.nl|comune\.[a-z]+\.it|who\.int|wmo\.int|icao\.int)$/.test(h); };
