// Turns the long lists of places into a button that opens a window with a search, the regions, the closest ones and good places to start.
// The select stays in the page, hidden, with its value and its change event, so the forms work as before. If the places cannot be downloaded, it comes back.
import { landHtml } from './flags.ts';
import { esc, name, photoHtml, type Place } from './specs.ts';
import { almost, match } from './words.ts';
type Item = Pick<Place, 'id' | 'name' | 'country' | 'region' | 'photo'> & { hotel: string; words: string; near: string[] };
interface Data { groups: string[]; popular: string[]; places: Item[]; }
const icon = (d: string) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
let data: Promise<Data> | undefined, box: HTMLDialogElement | undefined, now: { sel: HTMLSelectElement; btn: HTMLButtonElement } | undefined, make = '', list: Data;
const get = () => (data ??= fetch('/pick.json').then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Data>; }).catch((e) => { data = undefined; throw e; }));

/** The places already chosen beside this one. */
const beside = (s: HTMLSelectElement) => (s.dataset.keep ? s.dataset.keep.split(',') : [...s.form?.querySelectorAll<HTMLSelectElement>('select[data-pick]') ?? []].filter((x) => x !== s).map((x) => x.value)).filter(Boolean);
const row = (c: Item) => {
  const s = now!.sel, here = s.value === c.id, taken = !here && (beside(s).includes(c.id) || ![...s.options].some((o) => o.value === c.id && !o.disabled));
  return `<li><button type="button" data-id="${c.id}"${taken ? ' disabled' : ''}${here ? ' aria-current="true"' : ''}>${photoHtml(c)}<span><b>${esc(name(c))}</b><small>${taken ? 'Already chosen' : landHtml(c.country)}</small></span><em>${esc(c.hotel)}</em></button></li>`;
};
const part = (title: string, l: Item[]) => (l.length ? `<h3>${esc(title)}</h3><ul>${l.map(row).join('')}</ul>` : '');
const q = <T extends Element>(s: string) => box!.querySelector<T>(s)!;

function draw() {
  const text = q<HTMLInputElement>('input').value.trim(), by = (id: string) => list.places.find((c) => c.id === id)!;
  box!.querySelectorAll<HTMLButtonElement>('.pick-makes button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.make === make)));
  const out = q('.pick-list'), say = q('[role=status]');
  if (text || make) {
    const of = list.places.filter((c) => !make || c.region === make), exact = of.map((c) => [match(c.words, text), c] as const).filter(([n]) => n >= 0).sort((a, b) => a[0] - b[0]).map(([, c]) => c), l = exact.length ? exact : of.filter((c) => almost(c.words, text));
    out.innerHTML = l.length ? part(make && !text ? make : !exact.length ? 'Did you mean' : `${l.length} ${l.length === 1 ? 'place' : 'places'} found`, l) : `<p>No place matches${make ? ` in ${esc(make)}` : ''}. Try a shorter name, such as Rome or Bali.</p>`;
    say.textContent = l.length ? `${exact.length ? '' : 'No exact match. '}${l.length} ${exact.length ? '' : 'similar '}${l.length === 1 ? 'place' : 'places'}` : 'No place matches';
  } else {
    const others = beside(now!.sel), first = others.map(by).filter(Boolean), near = [...new Set(first.flatMap((c) => c.near))].filter((id) => !others.includes(id)).slice(0, 6);
    out.innerHTML = part(first.length === 1 ? `Close to ${name(first[0])}` : 'Close to these', near.map(by)) + part('Good places to start', list.popular.filter((id) => !near.includes(id) && !others.includes(id)).slice(0, 8).map(by));
    say.textContent = '';
  }
  out.scrollTop = 0;
}
function choose(id: string) {
  const { sel } = now!; box!.close();
  if (sel.value !== id) { sel.value = id; sel.dispatchEvent(new Event('change', { bubbles: true })); }
  sync();
}
/** Under the button on a computer, the whole screen on a phone. */
function put() {
  if (!box?.open || !now) return;
  if (innerWidth < 768) { box.removeAttribute('style'); return; }
  const r = now.btn.getBoundingClientRect(), w = Math.min(480, innerWidth - 24), h = Math.min(560, innerHeight - 24);
  box.style.cssText = `width:${w}px;height:${h}px;left:${Math.max(12, Math.min(r.left, innerWidth - w - 12))}px;top:${Math.max(12, Math.min(r.bottom + 6, innerHeight - h - 12))}px`;
}
function build() {
  box = document.createElement('dialog'); box.className = 'pick'; box.setAttribute('aria-labelledby', 'pick-h');
  box.innerHTML = `<div class="pick-top"><h2 id="pick-h" tabindex="-1"></h2><button type="button" class="pick-x" aria-label="Close">${icon('m6 6 12 12M18 6 6 18')}</button></div><input type="search" placeholder="Try Paris, Bali or NYC" aria-label="Find a place" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><div class="pick-row"><button type="button" class="pick-go" data-go="-1" aria-label="Previous regions">${icon('m15 5-7 7 7 7')}</button><div class="pick-makes" role="group" aria-label="Regions">${list.groups.map((m) => `<button type="button" data-make="${esc(m)}" aria-pressed="false"><span>${esc(m)}</span></button>`).join('')}</div><button type="button" class="pick-go" data-go="1" aria-label="More regions">${icon('m9 5 7 7-7 7')}</button></div><p class="sr" role="status"></p><div class="pick-list"></div>`;
  document.body.append(box);
  const input = q<HTMLInputElement>('input'), makes = q<HTMLElement>('.pick-makes');
  input.addEventListener('input', draw);
  box.addEventListener('click', (e) => {
    const t = e.target as Element, b = t.closest('button');
    if (t === box || b?.classList.contains('pick-x')) return box!.close();
    if (b?.dataset.id) return choose(b.dataset.id);
    if (b?.dataset.go) makes.scrollBy({ left: +b.dataset.go * makes.clientWidth * 0.8, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    if (b?.dataset.make) { make = make === b.dataset.make ? '' : b.dataset.make; draw(); }
  });
  // The arrows go through the results, Enter takes the first one, and a letter goes back to the search.
  box.addEventListener('keydown', (e) => {
    const all = [...box!.querySelectorAll<HTMLButtonElement>('.pick-list button:not(:disabled)')], at = all.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Enter' && e.target === input) { e.preventDefault(); if ((input.value.trim() || make) && all[0]) choose(all[0].dataset.id!); }
    else if (e.key === 'ArrowDown' && (at >= 0 || e.target === input)) { e.preventDefault(); all[Math.min(at + 1, all.length - 1)]?.focus(); }
    else if (e.key === 'ArrowUp' && at >= 0) { e.preventDefault(); (at ? all[at - 1] : input).focus(); }
    else if (at >= 0 && e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) input.focus();
  });
  box.addEventListener('close', () => { now?.btn.setAttribute('aria-expanded', 'false'); now?.btn.focus({ preventScroll: true }); });
  addEventListener('resize', put);
}
async function open(sel: HTMLSelectElement, btn: HTMLButtonElement) {
  btn.setAttribute('aria-busy', 'true');
  try { list = await get(); } catch { restore(sel, btn); return; } finally { btn.removeAttribute('aria-busy'); }
  if (box?.open) return;
  if (!box) build();
  now = { sel, btn }; make = ''; q<HTMLInputElement>('input').value = ''; q('#pick-h').textContent = btn.dataset.title!;
  draw(); q<HTMLElement>('.pick-makes').scrollLeft = 0; box!.showModal(); btn.setAttribute('aria-expanded', 'true'); put();
  // On a phone the keyboard would cover the list, so it waits for a tap on the search.
  (matchMedia('(pointer:coarse)').matches ? q<HTMLElement>('#pick-h') : q<HTMLInputElement>('input')).focus();
}
const made = new Map<HTMLSelectElement, HTMLButtonElement>();
/** Without the places, the plain list does the job. */
function restore(sel: HTMLSelectElement, btn: HTMLButtonElement) { made.delete(sel); btn.remove(); sel.hidden = false; document.querySelectorAll<HTMLLabelElement>(`label[for="${btn.id}"]`).forEach((l) => (l.htmlFor = sel.id)); sel.focus(); try { sel.showPicker(); } catch {} }
/** Writes on each button the place its select has now. */
const sync = () => made.forEach((b, s) => { b.firstElementChild!.textContent = s.selectedOptions[0]?.textContent ?? ''; });
if ('showModal' in HTMLDialogElement.prototype) document.querySelectorAll<HTMLSelectElement>('select[data-pick]').forEach((s) => {
  const b = document.createElement('button'), l = document.querySelector<HTMLLabelElement>(`label[for="${s.id}"]`);
  b.type = 'button'; b.id = `${s.id}-b`; b.className = `pickb ${s.className}`; b.dataset.title = s.dataset.pick || l?.textContent || 'Choose a place';
  b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false'); b.innerHTML = '<span></span>';
  if (l) { l.id ||= `${s.id}-l`; l.htmlFor = b.id; b.setAttribute('aria-labelledby', `${l.id} ${b.id}`); }
  s.hidden = true; s.after(b); made.set(s, b);
  b.addEventListener('pointerenter', () => { get().catch(() => {}); }, { once: true });
  b.addEventListener('click', () => open(s, b));
  s.addEventListener('change', sync);
});
sync(); document.addEventListener('picked', sync); addEventListener('pageshow', () => setTimeout(sync));
