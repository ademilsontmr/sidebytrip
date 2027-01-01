// What the share images of the lists and the information pages show. Every drawing here is ours.
export const css = `.trio{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px}.trio img{display:block;width:100%;height:218px;object-fit:cover;border-radius:20px;box-shadow:0 14px 40px -18px #0b2d5b55}.two{grid-template-columns:327px 327px}.four{grid-template-columns:repeat(4,minmax(0,1fr))}.four img{height:172px}.many{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:16px}.many img{display:block;width:100%;height:136px;object-fit:cover;border-radius:14px}.top{font-size:70px;line-height:1.05;letter-spacing:-.04em;font-weight:750;margin-bottom:26px;white-space:nowrap}.top.s{font-size:60px}.ask{display:grid;grid-template-columns:minmax(0,1fr) 440px;gap:48px;align-items:center}.ask h1{font-size:84px}.ask h1.s{font-size:68px}.ask svg{display:block;width:440px;height:310px;border-radius:24px;box-shadow:0 14px 40px -18px #0b2d5b55}`;
const art = (bg, d) => `<svg viewBox="0 0 440 310"><rect width="440" height="310" fill="${bg}"/>${d}</svg>`;
const N = '#0b2d5b', B = '#1f5fbf', L = '#8fb3ea', W = '#fff', G = '#c9d3e2', O = '#f2b53f', C = '#d9534a', E = '#5f9e6e';
const lines = (x, y, ws, h = 10, gap = 24, c = G) => ws.map((w, i) => `<rect x="${x}" y="${y + i * gap}" width="${w}" height="${h}" rx="${h / 2}" fill="${c}"/>`).join('');
const sheet = (x, y, w, h, d = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${W}"/><path d="M${x + w / 2} ${y}h${w / 2 - 14}a14 14 0 0 1 14 14v${h - 28}a14 14 0 0 1-14 14h-${w / 2 - 14}z" fill="#eef2f8"/>${d}`;
const A = {
  news: art('#fbe6e0', sheet(92, 48, 256, 214, `<rect x="116" y="72" width="208" height="26" rx="6" fill="${N}"/><rect x="116" y="116" width="96" height="74" rx="8" fill="${L}"/><path d="M120 190l30-38 22 24 14-14 26 28z" fill="${E}"/><circle cx="188" cy="136" r="10" fill="${O}"/>${lines(228, 118, [96, 96, 70])}${lines(116, 210, [208, 150])}`)),
  guides: art('#eaf3e6', `<path d="M220 92c-34-24-84-28-132-18v150c48-10 98-6 132 18z" fill="${W}"/><path d="M220 92c34-24 84-28 132-18v150c-48-10-98-6-132 18z" fill="#eef2f8"/><path d="M88 224v16c48-10 98-6 132 18 34-24 84-28 132-18v-16c-48-10-98-6-132 18-34-24-84-28-132-18z" fill="${B}"/>${lines(112, 106, [82, 82, 58], 9, 26)}<path d="M286 102a30 30 0 0 1 30 30c0 22-30 52-30 52s-30-30-30-52a30 30 0 0 1 30-30z" fill="${C}"/><circle cx="286" cy="132" r="12" fill="${W}"/>`),
  about: art('#fbeecb', `<path d="M220 42a78 78 0 0 0-78 78c0 62 78 148 78 148z" fill="${N}"/><path d="M220 42a78 78 0 0 1 78 78c0 62-78 148-78 148z" fill="${B}"/><rect x="216" y="42" width="8" height="226" fill="${W}"/><rect x="170" y="92" width="74" height="15" fill="${W}"/><rect x="194" y="128" width="78" height="15" fill="${W}"/>`),
  contact: art('#fbeecb', `<rect x="92" y="76" width="256" height="168" rx="16" fill="${W}"/><path d="M92 228l96-82h64l96 82a16 16 0 0 1-16 16H108a16 16 0 0 1-16-16z" fill="#e3e9f3"/><path d="M92 92a16 16 0 0 1 16-16h224a16 16 0 0 1 16 16L232 182a18 18 0 0 1-24 0z" fill="${B}"/><path d="M220 76h112a16 16 0 0 1 16 16L232 182a18 18 0 0 1-12 5z" fill="${N}"/><circle cx="340" cy="80" r="24" fill="${C}"/>`),
  methodology: art('#eaf3e6', `${sheet(84, 52, 226, 206, `<rect x="112" y="166" width="28" height="64" rx="5" fill="${L}"/><rect x="152" y="130" width="28" height="100" rx="5" fill="${B}"/><rect x="192" y="102" width="28" height="128" rx="5" fill="${N}"/><rect x="232" y="146" width="28" height="84" rx="5" fill="${O}"/>${lines(112, 78, [90])}`)}<rect x="318" y="212" width="74" height="22" rx="11" transform="rotate(45 318 212)" fill="${N}"/><circle cx="290" cy="186" r="48" fill="${W}" fill-opacity=".75" stroke="${N}" stroke-width="14"/><path d="M268 187l16 16 30-32" fill="none" stroke="${E}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`),
  privacy: art('#ece8f7', `<path d="M168 142v-34a52 52 0 0 1 104 0v34" fill="none" stroke="${N}" stroke-width="22"/><rect x="134" y="138" width="172" height="130" rx="20" fill="${B}"/><path d="M220 138h66a20 20 0 0 1 20 20v90a20 20 0 0 1-20 20h-66z" fill="#184d9d"/><circle cx="220" cy="192" r="17" fill="${W}"/><rect x="212" y="196" width="16" height="42" rx="8" fill="${W}"/>`),
  terms: art('#fbeecb', `${sheet(122, 40, 196, 232, `${lines(148, 72, [110], 16, 24, N)}${lines(148, 110, [144, 144, 144, 96])}<path d="M150 238c14-26 24-26 26-8s12 12 20-2 14-8 22 4" fill="none" stroke="${B}" stroke-width="6" stroke-linecap="round"/>`)}<g transform="rotate(38 300 200)"><rect x="288" y="120" width="24" height="96" fill="${O}"/><rect x="288" y="104" width="24" height="18" rx="5" fill="${C}"/><path d="M288 216h24l-12 28z" fill="#f4dcae"/><path d="M295 232h10l-5 12z" fill="${N}"/></g>`),
  disclaimer: art('#eaf3e6', `<path d="M220 40l92 32v76c0 62-42 102-92 124-50-22-92-62-92-124V72z" fill="${B}"/><path d="M220 40l92 32v76c0 62-42 102-92 124z" fill="${N}"/><circle cx="220" cy="106" r="15" fill="${W}"/><rect x="207" y="134" width="26" height="84" rx="13" fill="${W}"/>`),
  'advertising-disclosure': art('#fbe6e0', `<path d="M168 196l22 62a16 16 0 0 0 30-10l-16-52z" fill="${N}"/><rect x="100" y="112" width="92" height="90" rx="18" fill="${B}"/><path d="M180 112l112-56v202l-112-56z" fill="${W}"/><path d="M180 157h112v101l-112-56z" fill="#e3e9f3"/><rect x="284" y="46" width="22" height="222" rx="11" fill="${C}"/><path d="M330 120l34-18M334 157h40M330 194l34 18" stroke="${O}" stroke-width="12" stroke-linecap="round"/>`),
};
/** Page: title and line under it. The drawing has the same name. */
export const INFO = {
  news: ['Travel<br>news', 'Airports, costs and the places we compare'],
  guides: ['Travel<br>guides', 'What travel numbers mean'],
  about: ['About<br>SideByTrip', 'Who we are and what the site does'],
  contact: ['Contact<br>us', 'Questions and corrections'],
  methodology: ['Where the data<br>comes from', 'A public source for every number'],
  privacy: ['Privacy', 'What the site stores about a visit'],
  terms: ['Terms<br>of use', 'The rules for using the site'],
  disclaimer: ['Disclaimer', 'What the numbers can and cannot tell'],
  'advertising-disclosure': ['Advertising<br>disclosure', 'How ads work on this site'],
};
/** Lists of places: title and the places drawn. */
export const LISTS = {
  europe: ['Europe', ['paris', 'rome', 'london']],
  asia: ['Asia', ['tokyo', 'bangkok', 'singapore']],
  'united-states': ['United States', ['new-york', 'san-francisco', 'oahu']],
  'latin-america': ['Latin America', ['rio-de-janeiro', 'cancun', 'buenos-aires']],
  'middle-east-and-africa': ['Middle East and Africa', ['dubai', 'cairo', 'marrakech']],
  oceania: ['Oceania', ['sydney', 'melbourne']],
  places: ['All the places we compare', ['paris', 'tokyo', 'new-york', 'rome', 'bali', 'rio-de-janeiro', 'dubai', 'sydney', 'london', 'santorini']],
  compare: ['Compare up to four places', ['barcelona', 'hong-kong', 'miami', 'athens']],
};
export const infoCard = (k) => `<div class="ask"><h1${/Disclaimer|Advertising|data|SideByTrip/.test(INFO[k][0]) ? ' class="s"' : ''}>${INFO[k][0]}</h1>${A[k]}</div>`;
export const listCard = (title, photos) => `<div><div class="top${title.length > 20 ? ' s' : ''}">${title}</div><div class="${photos.length > 4 ? 'many' : ['', '', 'trio two', 'trio', 'trio four'][photos.length]}">${photos.join('')}</div></div>`;
