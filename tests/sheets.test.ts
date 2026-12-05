import { describe, expect, it } from 'vitest';
import { shortName } from '../src/lib/names';
import { getTableColumns } from 'drizzle-orm';
import { waitlistEntries } from '../src/lib/db/schema';
import { buildRows, cell, fmtDate, SHEET_HEADER, toSheetRow, type SheetEntry } from '../src/lib/sheets-core';

const entry = (over: Partial<SheetEntry> = {}): SheetEntry => ({
  id: 'a',
  email: 'ana@example.pt',
  emailRaw: 'Ana@Example.pt',
  name: 'Ana',
  phone: '+351 912 345 678',
  instagram: null,
  favoriteChapter: null,
  locale: 'pt',
  refCode: 'abc123',
  clientCode: 'c0ffee123456',
  pendingUpdate: null,
  referredBy: null,
  status: 'confirmed',
  confirmedAt: new Date('2026-12-01T10:05:00Z'),
  flagged: false,
  utmSource: 'instagram',
  utmMedium: null,
  utmCampaign: null,
  utmContent: null,
  referrer: null,
  ipHash: 'hash',
  consentAt: new Date('2026-12-01T10:00:00Z'),
  consentVersion: 'v',
  marketingOptIn: true,
  wantsPromoter: false,
  promoterStatus: null,
  promoterReviewedAt: null,
  promoterWelcomeSentAt: null,
  lastMovedUpEmailAt: null,
  createdAt: new Date('2026-12-01T10:00:00Z'),
  ...over,
});

describe('sheets', () => {
  it('same columns as the database table, same names and order, id first', () => {
    const dbColumns = Object.values(getTableColumns(waitlistEntries)).map((c) => c.name);
    expect(SHEET_HEADER).toEqual(dbColumns);
    expect(SHEET_HEADER[0]).toBe('id');
    expect(SHEET_HEADER).toContain('client_code');
    expect(SHEET_HEADER).toContain('ref_code');
  });

  it('one cell per column, with the database values', () => {
    const row = toSheetRow(entry({ pendingUpdate: { name: 'Ana R.' } }));
    const at = (col: string) => row[SHEET_HEADER.indexOf(col)];
    expect(row).toHaveLength(SHEET_HEADER.length);
    expect(row[0]).toBe('a');
    expect(at('email_raw')).toBe('Ana@Example.pt');
    expect(at('client_code')).toBe('c0ffee123456');
    expect(at('ref_code')).toBe('abc123');
    expect(at('marketing_opt_in')).toBe('true');
    expect(at('flagged')).toBe('false');
    expect(at('utm_medium')).toBe('');
    expect(at('confirmed_at')).toBe('2026-12-01 10:05');
    expect(at('pending_update')).toBe('{"name":"Ana R."}');
  });

  it('formats dates in Lisbon time', () => {
    expect(fmtDate(new Date('2026-12-01T10:05:00Z'))).toBe('2026-12-01 10:05'); // winter: UTC+0
    expect(fmtDate(new Date('2026-07-01T10:05:00Z'))).toBe('2026-07-01 11:05'); // summer: UTC+1
    expect(fmtDate(null)).toBe('');
  });

  it('neutralises formulas but keeps phones', () => {
    expect(cell('=HYPERLINK("x")')).toBe(`'=HYPERLINK("x")`);
    expect(cell('@SUM(A1)')).toBe(`'@SUM(A1)`);
    expect(cell('+cmd|calc')).toBe(`'+cmd|calc`);
    expect(cell('+351 912 345 678')).toBe('+351 912 345 678');
    expect(cell('-5')).toBe('-5');
    expect(cell(null)).toBe('');
  });

  it('builds rows: every signup (pending included), oldest first', () => {
    const rows = buildRows([
      entry({ id: 'new', createdAt: new Date('2026-12-02T00:00:00Z') }),
      entry({ id: 'pending', status: 'pending', confirmedAt: null, createdAt: new Date('2026-12-01T00:00:00Z') }),
      entry({ id: 'old', createdAt: new Date('2026-11-30T00:00:00Z'), status: 'unsubscribed' }),
    ]);
    expect(rows.map((r) => r[0])).toEqual(['old', 'pending', 'new']);
  });

  it('status and confirmed_at show whether the email was confirmed', () => {
    const status = SHEET_HEADER.indexOf('status');
    const at = SHEET_HEADER.indexOf('confirmed_at');
    const pending = toSheetRow(entry({ status: 'pending', confirmedAt: null }));
    expect([pending[status], pending[at]]).toEqual(['pending', '']);
    expect(toSheetRow(entry())[status]).toBe('confirmed');
  });
});

describe('shortName', () => {
  it('first name + last initial', () => expect(shortName('ana rita  silva')).toBe('Ana S.'));
  it('single name', () => expect(shortName('  joão ')).toBe('João'));
  it('empty', () => expect(shortName('   ')).toBe('—'));
});
