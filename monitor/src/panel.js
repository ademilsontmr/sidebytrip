// The panel: today's publications, the corrections, pages created or changed, and the health of the site.
import { day, nextRun, today } from './core.js';
import { CSS } from './style.js';

const TZ = 'America/Sao_Paulo', DAY = 864e5;
const ROUTINES = 'https://claude.ai/code/routines', ACTIONS = 'https://github.com/ademilsontmr/sidebytrip/actions';
const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const link = (u, text) => (/^https:\/\//.test(u ?? '') ? `<a href="${e(u)}" target="_blank" rel="noopener noreferrer">${e(text)}</a>` : e(text));
const format = (o, timeZone = TZ) => { const f = new Intl.DateTimeFormat('pt-BR', { timeZone, ...o }); return (t) => f.format(new Date(t)); };
const clock = format({ hour: '2-digit', minute: '2-digit' }), date = format({ day: '2-digit', month: '2-digit' });
// Days without a time (publishing dates) are read at noon UTC, so no time zone can move them.
const weekday = format({ weekday: 'short' }, 'UTC'), longDay = format({ weekday: 'long', day: 'numeric', month: 'long' }, 'UTC');
const noon = (iso) => Date.parse(`${iso}T12:00:00Z`);
const when = (t) => (t ? `${date(t)}, ${clock(t)}` : 'Nunca');
const n = (v) => (v == null ? '–' : v.toLocaleString('pt-BR'));
const plural = (v, one, many) => `${n(v)} ${v === 1 ? one : many}`;
const counts = (a, b) => [a && plural(a, 'nova', 'novas'), b && plural(b, 'atualizada', 'atualizadas')].filter(Boolean).join(' · ');

/** "há 3 h", "em 40 min". */
function relative(t, now) {
  const m = Math.round(Math.abs(now - t) / 6e4);
  const text = m < 60 ? `${m} min` : m < 48 * 60 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} dias`;
  return t > now ? `em ${text}` : `há ${text}`;
}
const table = (head, rows, empty) =>
  rows.length
    ? `<div class="box scroll"><table><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((cells) => `<tr>${cells.map((c, i) => `<td data-label="${head[i]}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : `<p class="box empty">${empty}</p>`;
const button = (text) => `<form method="post" action="/run"><button>${text}</button></form>`;
const KIND = { pair: 'Comparação', place: 'Lugar novo', news: 'Notícia', guide: 'Guia', fix: 'Correção' };
/** What a correction found, and the numbers of the site that look old. */
const found = (a) => [a.kind === 'fix' && !a.changed && 'Conferida, nada a corrigir.', ...(a.what ?? []), ...(a.open ?? []).map((x) => `Rever: ${x}`)].filter(Boolean).map((x) => e(x)).join('<br>');
const hosts = (a) => [...new Map((a.sources ?? []).map((u) => [new URL(u).hostname.replace('www.', ''), u]))].map(([h, u]) => link(u, h)).join(', ');

/** Pages created or updated in the last 7 days, by day. Each event is one publication, with its time. */
function pagesSection({ events, site, now }) {
  const base = noon(day(now));
  const days = Array.from({ length: 7 }, (_, i) => base - (6 - i) * DAY).map((t) => {
    const key = new Date(t).toISOString().slice(0, 10), list = events.filter((x) => day(Date.parse(x.t)) === key);
    const total = (isNew) => list.filter((x) => x.new === isNew).reduce((s, x) => s + x.n, 0);
    return { t, key, list, a: total(true), b: total(false) };
  });
  const most = Math.max(1, ...days.map((d) => d.a + d.b));
  const chart = days.map(({ t, key, a, b }) => {
    const bar = (v, kind) => (v ? `<i class="${kind}" style="height:${Math.max(4, Math.round((v / most) * 72))}px"></i>` : '');
    const label2 = `${key.slice(8)}/${key.slice(5, 7)}`;
    const body = `<b>${n(a + b)}</b><span class="bars">${bar(a, 'new')}${bar(b, 'upd')}</span><small>${e(weekday(t).replace('.', ''))}<br>${label2}</small>`;
    const label = `${label2}: ${plural(a, 'página nova', 'páginas novas')}, ${plural(b, 'atualização', 'atualizações')}`;
    return a + b ? `<a href="#d${key}" aria-label="${label}">${body}</a>` : `<span role="img" aria-label="${label}">${body}</span>`;
  }).join('');
  const publication = (x) => {
    const more = x.n - x.pages.length;
    const pages = `<ul>${x.pages.map(([path, title]) => `<li>${link(site + path, title)}<small>${e(path)}</small></li>`).join('')}${more > 0 ? `<li class="more">e mais ${n(more)}</li>` : ''}</ul>`;
    return `<li class="ev ${x.new ? 'is-new' : 'is-upd'}" style="grid-template-columns:6.4rem minmax(0,1fr)"><span><span class="tag ${x.new ? 'new' : 'upd'}">${x.new ? 'Nova' : 'Atualizada'}</span><br><small>${clock(Date.parse(x.t))}</small></span><div class="pages">${x.n > 5 ? `<details><summary>${n(x.n)} páginas</summary>${pages}</details>` : pages}</div></li>`;
  };
  const list = [...days].reverse().filter((d) => d.list.length).map((d, i) => `<details class="box day" id="d${d.key}"${i ? '' : ' open'}><summary><b>${e(longDay(d.t))}</b><span>${counts(d.a, d.b)}</span></summary><section><ul class="evs">${d.list.map(publication).join('')}</ul></section></details>`).join('');
  const sum = (k) => days.reduce((s, d) => s + d[k], 0);
  return { a: sum('a'), b: sum('b'), html: `<h2 id="paginas">Páginas do robô nos últimos 7 dias</h2><p class="sub">Com a hora de cada publicação. ${plural(sum('a'), 'página nova', 'páginas novas')} e ${plural(sum('b'), 'atualização', 'atualizações')}.</p>
<div class="box"><p class="legend"><i class="new"></i>Novas <i class="upd"></i>Atualizadas</p><div class="chart" style="grid-template-columns:repeat(7,minmax(0,1fr))">${chart}</div></div>
${list ? `<fieldset class="filter"><legend>Mostrar</legend><label><input type="radio" name="f" id="f-all" checked>Todas</label><label><input type="radio" name="f" id="f-new">Novas</label><label><input type="radio" name="f" id="f-upd">Atualizadas</label></fieldset>${list}` : '<p class="box empty">Nenhuma página criada ou atualizada nos últimos 7 dias.</p>'}` };
}

const STATES = { published: ['new', 'Publicado'], writing: ['upd', 'Em produção'], late: ['red', 'Atrasado'], waiting: ['', 'Aguardando'] };

export function panel({ S, status, error, t: now, msg, site }) {
  const runs = S.runs, last = runs[0], diario = status?.diario ?? [];
  const slots = status ? today(diario, now) : [], done = slots.filter((s) => s.article).length;
  const pages = status && pagesSection({ events: status.events, site, now });
  const late = slots.filter((s) => s.state === 'late'), fixes = diario.filter((a) => a.kind === 'fix'), week = diario.filter((a) => now - Date.parse(a.t) < 7 * DAY);
  const alerts = [
    error && `Não consegui ler o site: ${e(error)}`,
    late.length && `Não chegou no horário: ${late.map((s) => `${s.name.toLowerCase()} (${clock(s.start)})`).join(', ')}. ${link(ROUTINES, 'Ver a tarefa')} · ${link(ACTIONS, 'Ver o robô no GitHub')}`,
    !last && 'A primeira verificação ainda não rodou.',
    last && now - last.t > 3 * 36e5 && `A verificação de hora em hora está atrasada. A última foi ${relative(last.t, now)}.`,
    last?.errors.length > 0 && `A última verificação encontrou: ${e(last.errors.join('; '))}`,
  ].filter(Boolean);
  const kpi = (label, value, note, bad) => `<div${bad ? ' class="bad"' : ''}><span>${label}</span><b>${value}</b><small>${note}</small></div>`;
  const fold = (title, body) => `<details class="box fold"><summary>${title}</summary>${body}</details>`;
  const next = nextRun(now, diario), k = status?.sections;
  const content = k && [['Destinos', k.destinos, 'Um por dia'], ['Comparações escritas', k.comparacoes, 'Duas por dia, uma com o lugar novo'], ['Notícias', k.news, 'Uma por dia'], ['Guias', k.guias, 'Um por dia']];
  const facts = week.reduce((s, a) => s + a.facts, 0);

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Painel do SideByTrip</title><style>${CSS}</style></head>
<body><header><div class="in"><div><h1>Painel do SideByTrip</h1><p>Horários de Brasília. O dia vira à meia-noite de Nova York.</p></div><nav>${button('Verificar agora')}${link(site, 'Abrir o site')}</nav></div></header><main>
${msg ? `<p class="info" role="status">${e(msg)}</p>` : ''}
<div class="state${alerts.length ? ' bad' : ''}" role="status">${alerts.length ? `Precisa de atenção<ul>${alerts.map((a) => `<li>${a}</li>`).join('')}</ul>` : 'Tudo em dia. Nada precisa da sua revisão.'}</div>
<div class="box kpis">${kpi('Publicações de hoje', status ? `${done} de ${slots.length}` : '–', status ? '1 comparação, 1 lugar, 1 notícia, 1 guia, 1 correção' : 'Sem dados do site', late.length)}${kpi('Próxima publicação', relative(next, now), when(next))}${kpi('Fatos conferidos, 7 dias', status ? n(facts) : '–', 'Na fonte, antes de publicar')}${kpi('Última verificação', last ? relative(last.t, now) : 'Nunca', last ? `${when(last.t)}, ${e(last.action.toLowerCase())}` : 'Ainda não rodou', last?.errors.length)}</div>
<h2>Publicações de hoje</h2>${table(['Tipo', 'Situação', 'Página', 'Fatos conferidos'], slots.map((s) => { const [kind, text] = STATES[s.state], a = s.article; return [`<b>${s.name}</b><br><small>${clock(s.start)}</small>`, `<span class="tag ${kind}">${text}</span>`, a ? `${link(`${site}${a.path}`, a.title)}<br><small>${[when(Date.parse(a.t)), found(a)].filter(Boolean).join('<br>')}</small>` : '–', a ? `${n(a.facts)}<br><small>${hosts(a)}</small>` : '']; }), 'Aparece quando o site responder.')}
<p class="sub" style="margin-top:.8rem">${link(ROUTINES, 'Tarefa que escreve')} · ${link(ACTIONS, 'Robô que confere e publica')}</p>
<h2>Últimas correções</h2>${table(['Quando', 'Página', 'O que mudou', 'Fatos conferidos'], fixes.slice(0, 7).map((a) => [when(Date.parse(a.t)), link(`${site}${a.path}`, a.title), found(a), n(a.facts)]), 'A primeira correção ainda não saiu.')}
${pages?.html ?? ''}
<h2>Conteúdo do site</h2><p class="sub">Última publicação: ${when(status && Date.parse(status.built))}.</p>${table(['Seção', 'Páginas', 'Ritmo'], (content ?? []).map(([a, b, c]) => [`<b>${a}</b>`, n(b), c]), 'Aparece quando o site responder.')}
${fold(`Histórico do robô (${diario.length})`, table(['Quando', 'Tipo', 'Página', 'Fatos'], diario.map((a) => [when(Date.parse(a.t)), `<span class="tag ${a.new ? 'new' : 'upd'}">${KIND[a.kind]}</span>`, link(`${site}${a.path}`, a.title), n(a.facts)]), 'Nenhuma publicação ainda.'))}
${fold(`Últimas verificações (${Math.min(runs.length, 25)})`, table(['Quando', 'Tipo', 'Resultado', 'Erros'], runs.slice(0, 25).map((r) => [when(r.t), r.kind === 'manual' ? 'Manual' : 'De hora em hora', e(r.action), e(r.errors.join('; ') || '–')]), 'Ainda não rodou.'))}
<footer>Verificação automática de hora em hora.</footer></main></body></html>`;
}
