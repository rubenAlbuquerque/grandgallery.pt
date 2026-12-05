import { getImage } from 'astro:assets';
import { chapterName, chapterPhotos, chapters, nextChapter, site } from '@/config/site';
import { dict, path, type Locale } from '@/i18n';
import { photo } from '@/lib/photos';

/** schema.org JSON-LD shared by the public pages. Validate at https://search.google.com/test/rich-results */

const origin = `https://${site.domain}`;
const orgId = `${origin}/#organization`;

export function websiteLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${origin}/#website`,
    name: 'Grand Gallery',
    alternateName: 'Grand Gallery Lisboa',
    url: `${origin}/`,
    inLanguage: ['en', 'pt-PT'],
    publisher: { '@id': orgId },
  };
}

export function organizationLd(locale: Locale) {
  const sameAs = [site.social.instagram.url, site.social.tiktok.url, site.social.threads.url, site.social.facebook.url, site.social.shotgun.url].filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': orgId,
    name: 'Grand Gallery',
    alternateName: 'Grand Gallery Lisboa',
    url: `${origin}/`,
    email: site.contactEmail,
    logo: `${origin}/apple-touch-icon.png`,
    description: dict(locale).meta.brand,
    slogan: dict(locale).hero.tagline,
    areaServed: { '@type': 'City', name: 'Lisboa' },
    knowsAbout: ['Themed parties', 'Nightlife in Lisbon', 'Dress code events', 'Interactive event screens', 'DJ Live Jukebox', 'Apple and Google Wallet loyalty cards'],
    sameAs,
  };
}

/** The next chapter as an Event. */
export async function nextEventLd(locale: Locale) {
  const t = dict(locale);
  const p = chapterPhotos[nextChapter.slug];
  const img = p ? await getImage({ src: photo(p.photo), width: 1200, format: 'jpg' }) : undefined;
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: `${chapterName(nextChapter, locale)} — Grand Gallery`,
    startDate: nextChapter.date,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: 'Lisboa', address: { '@type': 'PostalAddress', addressLocality: 'Lisboa', addressCountry: 'PT' } },
    organizer: { '@type': 'Organization', '@id': orgId, name: 'Grand Gallery', url: `${origin}/` },
    description: `${t.meta.waitlistDescription} ${nextChapter.dressCode[locale]}`,
    ...(img ? { image: [new URL(img.src, origin).href] } : {}),
    typicalAgeRange: `${site.minAge}-`,
    url: new URL(locale === 'pt' ? '/pt/waitlist/' : '/waitlist/', origin).href,
    // TODO when tickets open: add `offers` ({ price, priceCurrency: 'EUR', availability, url: site.shotgunUrl, validFrom })
    // and the venue's full address in `location` (Google may not show an event without one).
  };
}

/** Every chapter (theme) as an ItemList: name, subtitle, description and dress code. */
export function chaptersLd(locale: Locale) {
  const t = dict(locale).chapters;
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Grand Gallery — ${t.title}`,
    url: new URL(`${path(locale, '/')}#chapters`, origin).href,
    numberOfItems: chapters.length,
    itemListElement: chapters.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: `${chapterName(c, locale)} — ${c.subtitle[locale]}`,
      description: `${c.description[locale]} ${t.dressCode}: ${c.dressCode[locale]}`,
    })),
  };
}
