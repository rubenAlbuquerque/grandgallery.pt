import type { APIRoute } from 'astro';
import { chapterName, chapters, nextChapter, site as config } from '@/config/site';
import { en } from '@/i18n/en';
import { pt } from '@/i18n/pt';

/**
 * llms.txt: the business summary AI models read first (https://llmstxt.org).
 * Built from site.ts and the EN/PT copy on every deploy, so it never goes stale.
 * Only facts that are already on the site: edit the copy there, not here.
 */
export const prerender = true;

export const GET: APIRoute = ({ site }) => {
  const origin = (site ?? new URL(`https://${config.domain}`)).origin;
  const url = (p: string) => `${origin}${p}`;
  const social = Object.values(config.social).filter((s) => s.url);

  const date = nextChapter.date
    ? new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(nextChapter.date))
    : 'date to be announced';

  const chapterLines = chapters.map((c) => {
    const names = c.name.en === c.name.pt ? c.name.en : `${c.name.en} (${c.name.pt})`;
    const when = c.status === 'next' ? ' **Next chapter.**' : c.status === 'past' ? ' Past chapter.' : '';
    return `- **${names}**, ${c.subtitle.en}.${when} ${c.description.en} Dress code: ${c.dressCode.en}`;
  });

  const faq = en.faq.groups.flatMap((g) => [`### ${g.t}`, '', ...g.items.map((i) => `- **${i.q}** ${i.a}`), '']);

  const body = `# Grand Gallery

> ${en.meta.brand}

Portuguese: ${pt.meta.brand}

Tagline: "${en.hero.tagline}" (PT: "${pt.hero.tagline}")

## Next party

${chapterName(nextChapter, 'en')} (${chapterName(nextChapter, 'pt')}), ${date}, Lisbon. ${nextChapter.description.en} Dress code: ${nextChapter.dressCode.en} The exact venue is revealed to guests.

Tickets are sold on Shotgun. People on the waitlist get ${config.earlyAccess.days} days of early access at the lowest price, before the public; after that, every ticket phase costs more. Confirmed list members get ${config.earlyAccessDiscountPct}% off the next event. Over ${config.minAge}s only.

## What every chapter includes

- A different iconic Lisbon venue, revealed to guests
- Full scenography around the theme, from the door to the last corner
- A mandatory, theme-specific dress code
- A DJ and a photobooth
- The digital experience below

## Digital experience

${en.experience.controllerTitle} No app needed: guests scan a code in the room and their browser becomes the controller.

${en.experience.features.map((f) => `- **${f.t}**: ${f.d}`).join('\n')}

## Chapters (themes)

Each theme happens once a year.

${chapterLines.join('\n')}

## FAQ

${faq.join('\n')}
## Contact

- Email: ${config.contactEmail}
${social.map((s) => `- ${s.url}`).join('\n')}

## Pages

- [Home (English)](${url('/')}): what Grand Gallery is, the experience, the chapters, FAQ
- [Início (Português)](${url('/pt/')}): the same page in Portuguese
- [Waitlist — ${chapterName(nextChapter, 'en')}](${url('/waitlist/')}): join the list for early access
- [Lista de espera — ${chapterName(nextChapter, 'pt')}](${url('/pt/waitlist/')})

## Optional

- [Privacy policy](${url('/privacy/')})
- [Terms](${url('/terms/')})
`;

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
