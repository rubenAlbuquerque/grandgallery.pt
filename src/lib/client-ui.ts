/** Small, pure helpers for the guest page tabs (src/components/client/). No DOM, no database. */
import type { Locale } from '@/i18n';

/** Where the guest is on the loyalty card: stamps on the current card and how many are left. */
export function stampProgress(totalStamps: number, perReward: number) {
  const per = Math.max(1, Math.floor(perReward));
  const onCard = Math.max(0, Math.floor(totalStamps)) % per;
  return { onCard, left: per - onCard, per };
}

/** "1 more…" or "{n} more…": picks the singular or plural template and fills in {n}. */
export function plural(n: number, one: string, many: string): string {
  return (n === 1 ? one : many).replace('{n}', String(n));
}

const timeFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** HH:MM in Lisbon time (the room's clock), whatever the server's time zone. */
export const lisbonTime = (iso: string): string => timeFmt.format(new Date(iso));

/** Amount in euros, in the page's language: "€4.50" / "4,50 €". */
export function euros(cents: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'pt' ? 'pt-PT' : 'en-IE', { style: 'currency', currency: 'EUR' }).format(cents / 100);
}
