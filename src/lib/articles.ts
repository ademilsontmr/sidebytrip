import { getCollection, type CollectionEntry } from 'astro:content';
import { byId } from './data.ts';
export type Kind = 'news' | 'guides';
export type Article = CollectionEntry<'news'> | CollectionEntry<'guides'>;
export const KINDS = { news: { name: 'News', one: 'News', schema: 'NewsArticle' }, guides: { name: 'Guides', one: 'Guide', schema: 'Article' } } as const;
/** Newest first. */
export const list = async (k: Kind): Promise<Article[]> => ([...(await getCollection(k))] as Article[]).sort((a, b) => b.data.date.localeCompare(a.data.date) || a.data.order - b.data.order);
export const face = (a: Article) => byId(a.data.places[0]);
export const path = (a: Article) => `/${a.collection}/${a.id}/`;
export const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
/** A page that is not News or Guides shows at most six articles, three on a phone, in full rows of three when there are enough. */
export const some = <T>(l: T[], max = 6) => l.slice(0, l.length < 3 ? l.length : Math.min(max, l.length - (l.length % 3)));
/** On a phone, a block of news takes two of the three places and "News and guides" the rest. */
export const PHONE_NEWS = 2;
export const placeRest = (news: number) => 3 - Math.min(news, PHONE_NEWS);
export const PER_PAGE = 9;
export const pages = (total: number) => Math.max(1, Math.ceil(total / PER_PAGE));
export const pagePath = (k: Kind, n: number) => (n === 1 ? `/${k}/` : `/${k}/page/${n}/`);
/** Page 2 and on. They only exist once there are more than nine articles. */
export const morePages = async (k: Kind) => Array.from({ length: pages((await list(k)).length) - 1 }, (_, i) => ({ params: { n: String(i + 2) }, props: { n: i + 2 } }));
/** A date for search engines: the day in New York, with its time zone ("2026-12-31T00:00:00-05:00"). */
export const moment = (d: string) => `${d}T00:00:00${new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', timeZoneName: 'longOffset' }).formatToParts(new Date(`${d}T05:00:00Z`)).find((x) => x.type === 'timeZoneName')!.value.slice(3)}`;
export const MAX_SOURCES = 5;
type Source = { name: string; url: string };
/** At most five sources on the page. */
export const shown = (all: Source[]) => all.slice(0, MAX_SOURCES);
