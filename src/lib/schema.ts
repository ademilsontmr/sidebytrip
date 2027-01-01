// Structured data. It only repeats what the page shows.
import { full, imageUrl, name, type Place } from './specs.ts';
const HOME = 'https://sidebytrip.com/';
export const ORG = { '@type': 'Organization', '@id': `${HOME}#organization`, name: 'SideByTrip', url: HOME, logo: { '@type': 'ImageObject', url: `${HOME}logo.png`, width: 512, height: 512 }, contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', url: `${HOME}contact/`, availableLanguage: 'English' } };
export const SITE = { '@type': 'WebSite', '@id': `${HOME}#website`, name: 'SideByTrip', url: HOME, inLanguage: 'en-US', publisher: { '@id': ORG['@id'] } };
const placeUrl = (c: Place) => `${HOME}places/${c.id}/`;
export const placeRef = (c: Place) => ({ '@type': 'TouristDestination', name: full(c), url: placeUrl(c) });
export const listSchema = (label: string, urls: [string, string][]) => ({ '@type': 'ItemList', name: label, numberOfItems: urls.length, itemListElement: urls.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, url: new URL(u, HOME).href })) });
export const placeSchema = (c: Place, description: string) => ({
  '@type': 'TouristDestination', '@id': `${placeUrl(c)}#place`, url: placeUrl(c), name: name(c), description, image: imageUrl(c),
  geo: { '@type': 'GeoCoordinates', latitude: c.at[0], longitude: c.at[1] }, containedInPlace: { '@type': 'Country', name: c.country },
  ...(c.heritage.length && { includesAttraction: c.heritage.map((x) => ({ '@type': 'TouristAttraction', name: x.name, url: `https://whc.unesco.org/en/list/${x.id}/` })) }),
  mainEntityOfPage: { '@id': `${placeUrl(c)}#webpage` },
});
