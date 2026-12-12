import { describe, expect, it } from 'vitest';
import { normalizeInstagram } from '../src/lib/instagram';
import { generatePassword, hashPassword, normalizePassword, verifyPassword } from '../src/lib/password';
import { mailboxFor } from '../src/lib/mailbox';
import { avatarHtml } from '../src/lib/board-html';
import { buildPhone, countryOptions } from '../src/lib/phone';
import { normalizeEmail, isDisposable } from '../src/lib/email-normalize';
import { fmt, path, alternatePath } from '../src/i18n';
import { en } from '../src/i18n/en';
import { pt } from '../src/i18n/pt';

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
  it('verifies the right password and rejects others', async () => {
    const stored = await hashPassword('k7mq-x2pa-9fbn');
    expect(stored).not.toContain('k7mq');
    expect(await verifyPassword('k7mq-x2pa-9fbn', stored)).toBe(true);
    expect(await verifyPassword('K7MQ X2PA 9FBN', stored)).toBe(true);
    expect(await verifyPassword('k7mq-x2pa-9fbm', stored)).toBe(false);
  });
  it('rejects when there is no stored password', async () => {
    expect(await verifyPassword('anything', null)).toBe(false);
    expect(await verifyPassword('anything', 'garbage')).toBe(false);
  });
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
