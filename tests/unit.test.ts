import { randomBytes, scryptSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { normalizeInstagram } from '../src/lib/instagram';
import { generatePassword, hashPassword, needsRehash, normalizePassword, verifyPassword } from '../src/lib/password';
import { qrMatrix, qrSvg, qrTable } from '../src/lib/qr';
import { STORY_H, storyDate, storyLayout, storyNameLines } from '../src/lib/story-layout';
import { bucketKey, dayBucketKey, HOUR, lisbonParts, lisbonShortDateTime, lisbonToUtc, period } from '../src/lib/stats-time';
import { isUniqueViolation } from '../src/lib/db/errors';
import { isAdminPath, securityHeaders } from '../src/lib/security-headers';

const PEPPER = 'test-pepper';
import { mailboxFor } from '../src/lib/mailbox';
import { avatarHtml } from '../src/lib/board-html';
import { buildPhone, countryOptions } from '../src/lib/phone';
import { normalizeEmail, isDisposable } from '../src/lib/email-normalize';
import { fmt, path, alternatePath } from '../src/i18n';
import { en } from '../src/i18n/en';
import { pt } from '../src/i18n/pt';
import { euros, lisbonTime, plural, stampProgress } from '../src/lib/client-ui';
import { CLIENT_TABS, emptyClientData } from '../src/components/client/types';

describe('normalizeEmail', () => {
  it('lowercases and trims', () => expect(normalizeEmail('  Ana@Example.PT ')).toBe('ana@example.pt'));
  it('collapses gmail dots and +tags', () => {
    expect(normalizeEmail('a.n.a+promo@gmail.com')).toBe('ana@gmail.com');
    expect(normalizeEmail('ana@googlemail.com')).toBe('ana@gmail.com');
  });
  it('strips +tags but keeps dots elsewhere', () => expect(normalizeEmail('a.na+x@sapo.pt')).toBe('a.na@sapo.pt'));
});

describe('isDisposable', () => {
  it('flags known throwaway domains', () => expect(isDisposable('x@mailinator.com')).toBe(true));
  it('allows normal domains', () => expect(isDisposable('x@gmail.com')).toBe(false));
});

describe('i18n', () => {
  it('interpolates', () => expect(fmt('#{pos} of {n}', { pos: 3, n: 10 })).toBe('#3 of 10'));
  it('builds localized paths', () => {
    expect(path('en', '/me')).toBe('/me');
    expect(path('pt', '/me')).toBe('/pt/me');
    expect(path('pt', '/')).toBe('/pt/');
  });
  it('maps to the alternate locale', () => {
    expect(alternatePath('/pt/waitlist', 'en')).toBe('/waitlist');
    expect(alternatePath('/waitlist', 'pt')).toBe('/pt/waitlist');
    expect(alternatePath('/', 'pt')).toBe('/pt/');
  });

  // Every key present in EN must exist in PT (TypeScript checks shape; this catches empty strings).
  const walk = (a: unknown, b: unknown, at: string): string[] => {
    if (typeof a === 'string') return typeof b === 'string' && b.trim() ? [] : [at];
    if (Array.isArray(a)) return a.flatMap((x, i) => walk(x, (b as unknown[])?.[i], `${at}[${i}]`));
    if (a && typeof a === 'object') return Object.keys(a).flatMap((k) => walk((a as never)[k], (b as never)?.[k], `${at}.${k}`));
    return [];
  };
  it('PT translation is complete', () => expect(walk(en, pt, 'pt')).toEqual([]));

  it('copy avoids banned vocabulary', () => {
    const all = JSON.stringify([en, pt]).toLowerCase();
    for (const banned of ['mega festa', 'noite de loucura', 'mega party', 'crazy night', 'balada', 'discoteca', 'last call', 'última chamada', 'masterpiece']) {
      expect(all, banned).not.toContain(banned);
    }
  });
});

describe('normalizeInstagram', () => {
  it('accepts @handle, bare handle and profile links', () => {
    expect(normalizeInstagram('@Ana.Silva')).toBe('ana.silva');
    expect(normalizeInstagram('  ana_silva ')).toBe('ana_silva');
    expect(normalizeInstagram('instagram.com/ana.silva')).toBe('ana.silva');
    expect(normalizeInstagram('https://www.instagram.com/ana.silva/?hl=pt')).toBe('ana.silva');
  });
  it('rejects what is not a username', () => {
    for (const v of ['', '   ', '@', 'ana silva', 'ana..silva', '.ana', 'ana.', 'a'.repeat(31), 'ana@gmail.com', 'https://tiktok.com/@ana']) {
      expect(normalizeInstagram(v)).toBeNull();
    }
  });
});

describe('buildPhone', () => {
  it('Portugal by default: 9 digits starting with 9 or 2', () => {
    expect(buildPhone('PT', '912 345 678')).toBe('+351 912345678');
    expect(buildPhone('PT', '213456789')).toBe('+351 213456789');
    expect(buildPhone('PT', '91234567')).toBeNull();
    expect(buildPhone('PT', '812345678')).toBeNull();
  });
  it('other countries: dial code + national number, trunk 0 dropped', () => {
    expect(buildPhone('GB', '07700 900123')).toBe('+44 7700900123');
    expect(buildPhone('BR', '(11) 91234-5678')).toBe('+55 11912345678');
    expect(buildPhone('IT', '06 1234 5678')).toBe('+39 0612345678');
  });
  it('keeps numbers already typed or autofilled in international form', () => {
    expect(buildPhone('PT', '+351 912 345 678')).toBe('+351 912345678');
    expect(buildPhone('PT', '0044 7700 900123')).toBe('+447700900123');
    expect(buildPhone('ES', '+33 6 12 34 56 78')).toBe('+33612345678');
  });
  it('rejects junk', () => {
    for (const v of ['', 'abc', '12', '+351 12', '9123456789012345678']) expect(buildPhone('PT', v)).toBeNull();
  });
  it('every dropdown option has a dial code; Portugal first', () => {
    const opts = countryOptions('pt');
    expect(opts[0]).toMatchObject({ code: 'PT', dial: '351' });
    expect(opts.every((o) => /^\d{1,4}$/.test(o.dial))).toBe(true);
    expect(new Set(opts.map((o) => o.code)).size).toBe(opts.length);
  });
});

describe('passwords', () => {
  it('generates readable passwords in groups of four', () => {
    const p = generatePassword();
    expect(p).toMatch(/^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/);
    expect(p).not.toMatch(/[01ilo]/);
    expect(generatePassword()).not.toBe(p);
  });
  it('forgives case, spaces and dashes when typed', () => expect(normalizePassword(' K7MQ x2pa-9FBN ')).toBe('k7mqx2pa9fbn'));
  it('hashes with HMAC: hmac$v1$<salt>$<hash>, salted', () => {
    const a = hashPassword('k7mq-x2pa-9fbn', PEPPER);
    expect(a).toMatch(/^hmac\$v1\$[A-Za-z0-9_-]{22}\$[A-Za-z0-9_-]{43}$/);
    expect(a).not.toContain('k7mq');
    expect(hashPassword('k7mq-x2pa-9fbn', PEPPER)).not.toBe(a);
    expect(needsRehash(a)).toBe(false);
  });
  it('verifies the right password and rejects others', async () => {
    const stored = hashPassword('k7mq-x2pa-9fbn', PEPPER);
    expect(await verifyPassword('k7mq-x2pa-9fbn', stored, PEPPER)).toBe(true);
    expect(await verifyPassword('K7MQ X2PA 9FBN', stored, PEPPER)).toBe(true);
    expect(await verifyPassword('k7mq-x2pa-9fbm', stored, PEPPER)).toBe(false);
  });
  it('a hash is useless without the pepper', async () => {
    const stored = hashPassword('k7mq-x2pa-9fbn', PEPPER);
    expect(await verifyPassword('k7mq-x2pa-9fbn', stored, 'another-pepper')).toBe(false);
  });
  it('still accepts legacy scrypt hashes, and flags them for rehash', async () => {
    // Made like the old hashPassword: "scrypt$N$r$p$salt$hash" (base64url), on the normalized password.
    const salt = randomBytes(16);
    const key = scryptSync('k7mqx2pa9fbn', salt, 32, { N: 16384, r: 8, p: 1 });
    const legacy = ['scrypt', 16384, 8, 1, salt.toString('base64url'), key.toString('base64url')].join('$');
    expect(await verifyPassword('K7MQ-x2pa-9fbn', legacy, PEPPER)).toBe(true);
    expect(await verifyPassword('k7mq-x2pa-9fbm', legacy, PEPPER)).toBe(false);
    expect(needsRehash(legacy)).toBe(true);
  });
  it('rejects when there is no stored password', async () => {
    expect(await verifyPassword('anything', null, PEPPER)).toBe(false);
    expect(await verifyPassword('anything', 'garbage', PEPPER)).toBe(false);
    expect(await verifyPassword('anything', 'hmac$v1$broken', PEPPER)).toBe(false);
    expect(needsRehash(null)).toBe(false);
  });
});

describe('QR in emails (HTML table)', () => {
  // What a guest's QR holds (clientQrUrl): the guest page without a session code.
  const url = 'https://grandgallery.pt/pt/cliente/a3f91c2b77de';
  /** Reads the modules back from the table. */
  const parse = (html: string) =>
    [...html.matchAll(/<tr[^>]*>(.*?)<\/tr>/g)].map(([, cells]) =>
      [...cells!.matchAll(/<td([^>]*)><\/td>/g)].flatMap(([, attrs]) => Array<boolean>(Number(attrs!.match(/colspan=(\d+)/)?.[1] ?? 1)).fill(attrs!.includes('bgcolor'))),
    );
  it('draws exactly the modules of the page QR (same URL, same settings)', () => {
    const matrix = qrMatrix(url);
    expect(parse(qrTable(url))).toEqual(matrix);
    // The page's SVG comes from the same encoder and settings: same size, in modules of 8 px.
    expect(qrSvg(url)).toContain(`viewBox="0 0 ${matrix.length * 8} ${matrix.length * 8}"`);
    expect(matrix.flat().filter(Boolean).length).toBeGreaterThan(100);
  });
  it('stays small (Gmail clips emails over 102 KB) and about 220 px wide', () => {
    const html = qrTable(url);
    expect(html.length).toBeLessThan(30_000);
    const width = Number(html.match(/width=(\d+)/)?.[1]);
    expect(width).toBeGreaterThanOrEqual(200);
    expect(width).toBeLessThanOrEqual(260);
    expect(html).not.toContain('<img');
  });
});

describe('story image layout', () => {
  const text = { kicker: 'Private list', name: 'Carnival Heist', date: '30 · 01 · 2027 - Lisbon', onList: 'on the list', link: 'grandgallery.pt/w/abc2345', tagline: 'The room is the set.', accent: '#8E1B2E' };
  it('splits the party name on two lines', () => {
    expect(storyNameLines('Assalto ao Carnaval')).toEqual(['Assalto ao', 'Carnaval']);
    expect(storyNameLines('Halloween')).toEqual(['Halloween']);
  });
  it('formats the date in Lisbon time', () => {
    expect(storyDate('2027-01-30T22:00:00+00:00')).toBe('30 · 01 · 2027');
    expect(storyDate('2027-01-30T23:30:00+00:00')).toBe('30 · 01 · 2027');
    expect(storyDate(undefined)).toBe('');
  });
  it('keeps every line inside the image, top to bottom without overlaps', () => {
    for (const pos of [12, null]) {
      const lines = storyLayout(text, pos);
      expect(lines.map((l) => l.text)).toContain('PRIVATE LIST');
      expect(lines.some((l) => l.text === '#12')).toBe(pos !== null);
      const ys = lines.map((l) => l.y);
      expect(Math.min(...ys)).toBeGreaterThan(100);
      expect(Math.max(...ys)).toBeLessThan(STORY_H - 150);
      const sorted = [...lines].sort((a, b) => a.y - b.y);
      for (let i = 1; i < sorted.length; i++) expect(sorted[i]!.y - sorted[i - 1]!.y).toBeGreaterThanOrEqual((sorted[i]!.size + sorted[i - 1]!.size) / 2 * 0.8);
    }
  });
});

describe('admin chart buckets (Lisbon time on SQLite)', () => {
  it('reads Lisbon wall-clock time across summer and winter time', () => {
    expect(lisbonParts(Date.UTC(2026, 6, 1, 12))).toMatchObject({ y: 2026, m: 7, d: 1, h: 13 }); // summer: UTC+1
    expect(lisbonParts(Date.UTC(2026, 11, 1, 12))).toMatchObject({ y: 2026, m: 12, d: 1, h: 12 }); // winter: UTC+0
    expect(lisbonToUtc(2026, 7, 1, 13)).toBe(Date.UTC(2026, 6, 1, 12));
    expect(lisbonToUtc(2026, 12, 1, 0)).toBe(Date.UTC(2026, 11, 1, 0));
  });
  it('puts an instant in its hour, day and Monday-week bucket', () => {
    const t = Date.UTC(2026, 6, 1, 23, 30); // Wed 1 Jul 23:30 UTC = Thu 2 Jul 00:30 in Lisbon
    expect(bucketKey(t, 'hour')).toBe('2026-07-02T00:00');
    expect(bucketKey(t, 'day')).toBe('2026-07-02T00:00');
    expect(bucketKey(t, 'week')).toBe('2026-06-29T00:00');
    expect(dayBucketKey('2026-07-02', 'week')).toBe('2026-06-29T00:00');
    expect(dayBucketKey('2026-07-02', 'day')).toBe('2026-07-02T00:00');
  });
  it('builds a period of buckets ending now, and the period before it', () => {
    const now = Date.UTC(2026, 11, 12, 15, 20);
    const d = period('day', 7, now);
    expect(d.keys).toHaveLength(7);
    expect(d.keys.at(-1)).toBe('2026-12-12T00:00');
    expect(d.keys[0]).toBe('2026-12-06T00:00');
    expect(d.start).toBe(Date.UTC(2026, 11, 6));
    expect(d.prevStart).toBe(Date.UTC(2026, 10, 29));
    const h = period('hour', 24, now);
    expect(h.keys).toHaveLength(24);
    expect(h.keys.at(-1)).toBe('2026-12-12T15:00');
    expect(h.start).toBe(Date.UTC(2026, 11, 11, 16));
    expect(new Set(h.keys).size).toBe(24);
    const w = period('week', 26, now);
    expect(w.keys.at(-1)).toBe('2026-12-07T00:00'); // Monday
    expect(new Set(w.keys).size).toBe(26);
  });
  it('the EU summer-time arithmetic matches Intl (Europe/Lisbon) for every hour of 2024–2030', () => {
    const intl = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23', weekday: 'short' });
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    for (let t = Date.UTC(2024, 0, 1); t < Date.UTC(2031, 0, 1); t += HOUR) {
      const p = Object.fromEntries(intl.formatToParts(t).map((x) => [x.type, x.value]));
      const want = { y: +p.year!, m: +p.month!, d: +p.day!, h: +p.hour!, dow: days.indexOf(p.weekday!) };
      const got = lisbonParts(t);
      if (got.y !== want.y || got.m !== want.m || got.d !== want.d || got.h !== want.h || got.dow !== want.dow) {
        expect(got, new Date(t).toISOString()).toMatchObject(want);
      }
    }
  });
  it('list dates read as pt-PT Intl in Lisbon time', () => {
    const intl = new Intl.DateTimeFormat('pt-PT', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Lisbon' });
    for (let t = Date.UTC(2026, 0, 1, 0, 7); t < Date.UTC(2028, 0, 1); t += 37 * 60_000 + 13_000) {
      if (lisbonShortDateTime(t) !== intl.format(t)) expect(lisbonShortDateTime(t), new Date(t).toISOString()).toBe(intl.format(t));
    }
    expect(lisbonShortDateTime(Date.UTC(2026, 9, 25, 0, 59))).toBe('25/10/26, 01:59'); // just before the October change
    expect(lisbonShortDateTime(Date.UTC(2026, 9, 25, 1, 0))).toBe('25/10/26, 01:00'); // just after it
  });
  it('every UTC hour of a period lands in one of its buckets, also across the clock change', () => {
    const now = Date.UTC(2026, 10, 2, 10); // a week after the October change
    for (const [unit, count] of [['hour', 24], ['day', 15], ['week', 26]] as const) {
      const p = period(unit, count, now);
      const keys = new Set(p.keys);
      for (let t = p.start; t <= now; t += HOUR) expect(keys.has(bucketKey(t, unit)), `${unit} ${new Date(t).toISOString()}`).toBe(true);
    }
  });
});

describe('database errors', () => {
  it('recognises a unique violation on a column, also wrapped by Drizzle', () => {
    const d1 = new Error('D1_ERROR: UNIQUE constraint failed: waitlist_entries.email: SQLITE_CONSTRAINT');
    const wrapped = Object.assign(new Error('Failed query: insert into "waitlist_entries" …'), { cause: d1 });
    expect(isUniqueViolation(wrapped, 'waitlist_entries.email')).toBe(true);
    expect(isUniqueViolation(wrapped, 'waitlist_entries.ref_code')).toBe(false);
    expect(isUniqueViolation(new Error('no such table'), 'waitlist_entries.email')).toBe(false);
  });
});

describe('security headers (Worker answers)', () => {
  it('every answer gets the base headers; admin pages are never indexed or cached', () => {
    expect(securityHeaders('/pt/abc/cliente/x')).toMatchObject({ 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff' });
    expect(securityHeaders('/pt/abc/cliente/x')['Cache-Control']).toBeUndefined();
    expect(securityHeaders('/AbCdEfGhIjKlMn_-/admin/waitlist')).toMatchObject({ 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' });
    expect(isAdminPath('/admin')).toBe(true);
    expect(isAdminPath('/administrator')).toBe(false);
  });
});

describe('CPU budget (Cloudflare free plan: 10 ms per request)', () => {
  /** Average milliseconds of one call. */
  const time = (fn: () => unknown, n = 50) => {
    fn(); // warm-up
    const t = performance.now();
    for (let i = 0; i < n; i++) fn();
    return (performance.now() - t) / n;
  };
  it('password hash and check: well under 1 ms', async () => {
    const stored = hashPassword('k7mq-x2pa-9fbn', PEPPER);
    expect(time(() => hashPassword('k7mq-x2pa-9fbn', PEPPER))).toBeLessThan(1);
    const t = performance.now();
    for (let i = 0; i < 50; i++) await verifyPassword('k7mq-x2pa-9fbn', stored, PEPPER);
    expect((performance.now() - t) / 50).toBeLessThan(1);
  });
  it('email QR table: under 2 ms', () => expect(time(() => qrTable('https://grandgallery.pt/pt/cliente/a3f91c2b77de'))).toBeLessThan(2));
  it('admin chart: 10 000 rows placed in Lisbon buckets in under 5 ms', () =>
    expect(time(() => { for (let i = 0; i < 10_000; i++) bucketKey(Date.UTC(2026, 0, 1) + i * HOUR, 'week'); }, 5)).toBeLessThan(5));
  it('story layout: under 1 ms', () => expect(time(() => storyLayout({ kicker: 'a', name: 'b c', date: 'd', onList: 'e', link: 'f', tagline: 'g', accent: '#000' }, 3))).toBeLessThan(1));
});

describe('mailboxFor', () => {
  it('finds the webmail of common providers', () => {
    expect(mailboxFor('ana@gmail.com')?.name).toBe('Gmail');
    expect(mailboxFor('Ana@GoogleMail.com')?.name).toBe('Gmail');
    expect(mailboxFor('ana@hotmail.pt')?.name).toBe('Outlook');
    expect(mailboxFor('ana@outlook.com')?.name).toBe('Outlook');
    expect(mailboxFor('ana@icloud.com')?.name).toBe('iCloud Mail');
    expect(mailboxFor('ana@sapo.pt')?.name).toBe('SAPO Mail');
  });
  it('searches every Gmail folder, spam included', () => expect(mailboxFor('ana@gmail.com')?.url).toContain('in%3Aanywhere'));
  it('returns null for unknown domains', () => expect(mailboxFor('ana@empresa.pt')).toBeNull());
});

describe('avatarHtml', () => {
  it('shows the initials under the photo, which removes itself when missing', () => {
    const html = avatarHtml({ rank: 1, name: 'Rúben A.', photo: '/api/avatar/abcd1234' });
    expect(html).toContain('>RA<');
    expect(html).toContain('src="/api/avatar/abcd1234"');
    expect(html).toContain('onerror="this.remove()"');
  });
  it('escapes names and works without a photo', () => {
    const html = avatarHtml({ rank: 2, name: '<b>x', photo: null }, 'h-8 w-8', false);
    expect(html).not.toContain('<b>');
    expect(html).not.toContain('<img');
  });
});

describe('guest page tabs', () => {
  it('every tab has a label in EN and PT, in the agreed order', () => {
    expect(CLIENT_TABS).toEqual(['ticket', 'wallet', 'livecam', 'jukebox', 'feedback']);
    for (const key of CLIENT_TABS) {
      expect(en.client.tabs[key], `en ${key}`).toBeTruthy();
      expect(pt.client.tabs[key], `pt ${key}`).toBeTruthy();
    }
    expect(pt.client.tabs.ticket).toBe('Bilhete');
  });
  it('copy calls them guests, never clients', () => {
    const all = JSON.stringify([en.client, pt.client]).toLowerCase();
    for (const word of ['client', 'customer', 'cliente']) expect(all, word).not.toContain(word);
  });
  it('counts stamps on the current card', () => {
    expect(stampProgress(0, 5)).toEqual({ onCard: 0, left: 5, per: 5 });
    expect(stampProgress(3, 5)).toEqual({ onCard: 3, left: 2, per: 5 });
    expect(stampProgress(5, 5)).toEqual({ onCard: 0, left: 5, per: 5 });
    expect(stampProgress(8, 5)).toEqual({ onCard: 3, left: 2, per: 5 });
  });
  it('singular and plural', () => {
    expect(plural(1, pt.client.wallet.leftOne, pt.client.wallet.leftMany)).toBe('Falta 1 para a próxima bebida.');
    expect(plural(4, pt.client.wallet.leftOne, pt.client.wallet.leftMany)).toBe('Faltam 4 para a próxima bebida.');
    expect(plural(2, en.client.wallet.leftOne, en.client.wallet.leftMany)).toBe('2 more for your next drink.');
  });
  it('times in Lisbon, amounts in euros', () => {
    expect(lisbonTime('2027-01-30T23:05:00Z')).toBe('23:05'); // winter: UTC+0
    expect(lisbonTime('2027-07-30T23:05:00Z')).toBe('00:05'); // summer: UTC+1
    expect(euros(450, 'en')).toBe('€4.50');
    expect(euros(450, 'pt').replace(/\s/g, ' ')).toBe('4,50 €');
  });
  it('starts empty, with the night features off', () => {
    expect(emptyClientData.liveCam.enabled).toBe(false);
    expect(emptyClientData.jukebox.enabled).toBe(false);
    expect(emptyClientData.checkedInAt).toBeNull();
  });
});
