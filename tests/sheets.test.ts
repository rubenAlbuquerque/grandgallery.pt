import { describe, expect, it } from 'vitest';
import { shortName } from '../src/lib/names';
import { buildRows, cell, countRefs, fmtDate, SHEET_HEADER, toSheetRow, type SheetEntry } from '../src/lib/sheets-core';

const entry = (over: Partial<SheetEntry> = {}): SheetEntry => ({
  id: 'a',
  email: 'ana@example.pt',
  emailRaw: 'Ana@Example.pt',
  name: 'Ana',
  phone: '+351 912 345 678',
  instagram: null,
  zone: null,
  ageRange: null,
  favoriteChapter: null,
  locale: 'pt',
  refCode: 'abc123',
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
  it('one cell per header column, id first', () => {
    const row = toSheetRow(entry(), 2);
    expect(row).toHaveLength(SHEET_HEADER.length);
    expect(row[0]).toBe('a');
    expect(row[SHEET_HEADER.indexOf('Email')]).toBe('Ana@Example.pt');
    expect(row[SHEET_HEADER.indexOf('Amigos confirmados')]).toBe('2');
    expect(row[SHEET_HEADER.indexOf('Consentimento marketing')]).toBe('Sim');
    expect(row[SHEET_HEADER.indexOf('UTM medium')]).toBe('');
  });

  it('never sends the ip hash', () => expect(toSheetRow(entry(), 0)).not.toContain('hash'));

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

  it('counts only confirmed, unflagged friends', () => {
    const refs = countRefs([
      entry({ id: 'b', referredBy: 'a' }),
      entry({ id: 'c', referredBy: 'a', flagged: true }),
      entry({ id: 'd', referredBy: 'a', status: 'pending' }),
    ]);
    expect(refs.get('a')).toBe(1);
  });

  it('builds rows: every signup (pending included), oldest first', () => {
    const rows = buildRows([
      entry({ id: 'new', createdAt: new Date('2026-12-02T00:00:00Z') }),
      entry({ id: 'pending', status: 'pending', confirmedAt: null, createdAt: new Date('2026-12-01T00:00:00Z') }),
      entry({ id: 'old', createdAt: new Date('2026-11-30T00:00:00Z'), status: 'unsubscribed' }),
    ]);
    expect(rows.map((r) => r[0])).toEqual(['old', 'pending', 'new']);
  });

  it('"Email confirmado": Não until the link is clicked, then Sim', () => {
    const col = SHEET_HEADER.indexOf('Email confirmado');
    expect(col).toBe(SHEET_HEADER.indexOf('Email') + 1);
    expect(toSheetRow(entry({ status: 'pending', confirmedAt: null }), 0)[col]).toBe('Não');
    expect(toSheetRow(entry(), 0)[col]).toBe('Sim');
    expect(toSheetRow(entry({ status: 'unsubscribed' }), 0)[col]).toBe('Sim');
  });

  it('promoter request column', () => {
    const col = SHEET_HEADER.indexOf('Pedido de promotor');
    expect(toSheetRow(entry(), 0)[col]).toBe('');
    expect(toSheetRow(entry({ wantsPromoter: true }), 0)[col]).toBe('Pendente');
    expect(toSheetRow(entry({ wantsPromoter: true, promoterStatus: 'approved' }), 0)[col]).toBe('Aprovado');
  });
});

describe('shortName', () => {
  it('first name + last initial', () => expect(shortName('ana rita  silva')).toBe('Ana S.'));
  it('single name', () => expect(shortName('  joão ')).toBe('João'));
  it('empty', () => expect(shortName('   ')).toBe('—'));
});

describe('sheets instagram column', () => {
  it('next to the phone, as a profile link', () => {
    const col = SHEET_HEADER.indexOf('Instagram');
    expect(col).toBe(SHEET_HEADER.indexOf('Telefone') + 1);
    expect(toSheetRow(entry({ wantsPromoter: true, instagram: 'ana.silva' }), 0)[col]).toBe('https://www.instagram.com/ana.silva/');
    expect(toSheetRow(entry(), 0)[col]).toBe('');
  });
});
