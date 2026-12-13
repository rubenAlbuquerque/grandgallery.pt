// Pure helper (no DOM, no Astro imports) so it can be unit-tested: where everything goes on the 1080×1920
// Instagram Story image that src/scripts/story.ts draws in the browser.

export const STORY_W = 1080;
export const STORY_H = 1920;

/** What the image says. Built by the promoter page from i18n and the site config. */
export type StoryText = {
  /** Pill above the party name ("Private list"). */
  kicker: string;
  /** Party name, split on two lines by storyNameLines. */
  name: string;
  /** "30 · 01 · 2027 - Lisbon". */
  date: string;
  /** Under the position ("on the list"). */
  onList: string;
  /** "grandgallery.pt/w/<ref code>". */
  link: string;
  tagline: string;
  /** Pill colour: the next party's accent. */
  accent: string;
};

/** Party name on two lines: everything but the last word, then the last word. */
export function storyNameLines(name: string): string[] {
  const words = name.trim().split(/\s+/);
  return words.length > 1 ? [words.slice(0, -1).join(' '), words.at(-1)!] : [name.trim()];
}

/** "2027-01-30T22:00:00+00:00" → "30 · 01 · 2027" (Lisbon time). */
export function storyDate(iso: string | undefined): string {
  if (!iso) return '';
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('day')} · ${get('month')} · ${get('year')}`;
}

/** One line of text, centred on the image. `y` is the middle of the line. */
export type StoryLine = { text: string; y: number; size: number; font: 'serif' | 'sans'; color: string; spacing: number; pill?: { bg: string; fg?: string; padX: number; padY: number } };

const SIDE_TOP = 150;
const BOTTOM = STORY_H - 220;
/** Height of a line box of "normal" line height (Inter/Gloock ≈ 1.2). */
const box = (size: number) => Math.round(size * 1.2);

/**
 * The three blocks of the design, as in the original server-rendered image: the logo at the top, the party in
 * the middle, the position and link at the bottom; the middle block sits halfway between the other two.
 */
export function storyLayout(t: StoryText, position: number | null): StoryLine[] {
  const CREAM = '#F6E1B8';
  const SOFT = '#E8DCC8';
  const lines: StoryLine[] = [];

  // Top: GRAND / GALLERY / LISBOA
  let y = SIDE_TOP;
  lines.push({ text: 'GRAND', y: y + 46, size: 92, font: 'serif', color: CREAM, spacing: 4 });
  lines.push({ text: 'GALLERY', y: y + 92 + 46, size: 92, font: 'serif', color: CREAM, spacing: 4 });
  lines.push({ text: 'LISBOA', y: y + 184 + 18 + box(24) / 2, size: 24, font: 'sans', color: '#ffffff', spacing: 18 });
  const topEnd = y + 184 + 18 + box(24);

  // Bottom block, measured from the bottom edge up.
  const pillLink = box(36) + 48;
  const bottomH = (position ? 200 : 0) + 8 + box(32) + 56 + pillLink + 26 + box(26);
  y = BOTTOM - bottomH;
  const bottomStart = y;
  if (position) lines.push({ text: `#${position}`, y: y + 100, size: 200, font: 'serif', color: CREAM, spacing: 0 });
  y += (position ? 200 : 0) + 8;
  lines.push({ text: t.onList, y: y + box(32) / 2, size: 32, font: 'sans', color: SOFT, spacing: 0 });
  y += box(32) + 56;
  lines.push({ text: t.link, y: y + pillLink / 2, size: 36, font: 'sans', color: '#0B0907', spacing: 1, pill: { bg: CREAM, padX: 48, padY: 24 } });
  y += pillLink + 26;
  lines.push({ text: t.tagline, y: y + box(26) / 2, size: 26, font: 'sans', color: SOFT, spacing: 0 });

  // Middle block, centred in the space left between the two.
  const names = storyNameLines(t.name);
  const nameLine = Math.round(124 * 1.02);
  const pillKicker = box(28) + 20;
  const middleH = pillKicker + 34 + names.length * nameLine + 26 + box(34);
  y = topEnd + (bottomStart - topEnd - middleH) / 2;
  lines.push({ text: t.kicker.toUpperCase(), y: y + pillKicker / 2, size: 28, font: 'sans', color: '#ffffff', spacing: 10, pill: { bg: t.accent, padX: 24, padY: 10 } });
  y += pillKicker + 34;
  for (const n of names) {
    lines.push({ text: n, y: y + nameLine / 2, size: 124, font: 'serif', color: CREAM, spacing: 0 });
    y += nameLine;
  }
  y += 26;
  lines.push({ text: t.date, y: y + box(34) / 2, size: 34, font: 'sans', color: SOFT, spacing: 0 });

  return lines.filter((l) => l.text);
}
