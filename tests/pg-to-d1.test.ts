// The Postgres → D1 import (scripts/pg-to-d1.mjs): its INSERTs must load into the D1 schema and read back right.
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { d1Tables, insertSql, literal } from '../scripts/pg-to-d1.mjs';

/** A fresh in-memory SQLite with the D1 migrations applied (D1 is SQLite). */
function d1() {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').filter((f) => f.endsWith('.sql')).sort()) {
    for (const stmt of readFileSync(`migrations/${f}`, 'utf8').split('--> statement-breakpoint')) if (stmt.trim()) db.exec(stmt);
  }
  return db;
}

describe('Postgres → D1 import', () => {
  it('reads every table and column of the D1 schema from the migrations', () => {
    const t = d1Tables();
    expect([...t.keys()].sort()).toEqual(['audit_log', 'link_visits', 'passwords', 'rate_limits', 'site_visits', 'ticket_sales', 'tokens', 'waitlist_entries']);
    const entries = t.get('waitlist_entries')!;
    expect(entries.find((c: { name: string }) => c.name === 'client_code')).toMatchObject({ notNull: true });
    expect(entries.find((c: { name: string }) => c.name === 'pending_update')).toMatchObject({ notNull: false });
  });

  it('turns Postgres values into SQLite literals', () => {
    expect(literal(null)).toBe('NULL');
    expect(literal(new Date(Date.UTC(2026, 11, 13, 10)))).toBe(String(Date.UTC(2026, 11, 13, 10)));
    expect(literal(true)).toBe('1');
    expect(literal(false)).toBe('0');
    expect(literal(42)).toBe('42');
    expect(literal("O'Neil")).toBe("'O''Neil'");
    expect(literal({ name: "Zé d'Ávila" })).toBe(`'{"name":"Zé d''Ávila"}'`);
  });

  it('a row as node-postgres returns it loads into D1 and reads back the same', () => {
    const db = d1();
    const created = new Date(Date.UTC(2026, 10, 1, 18, 30, 12, 345));
    const pgRow = {
      id: '8f14e45f-ceea-467f-a8f5-1a2b3c4d5e6f',
      email: 'ana@example.com',
      email_raw: 'Ana@Example.com',
      name: "Ana d'Ornelas",
      phone: null,
      instagram: 'ana.o',
      favorite_chapter: null,
      locale: 'pt',
      ref_code: 'abc1234',
      client_code: 'a3f91c2b77de',
      pending_update: { name: 'Ana O.', phone: '+351 912345678' },
      referred_by: null,
      status: 'confirmed',
      confirmed_at: created,
      flagged: false,
      utm_source: 'instagram',
      utm_medium: null,
      utm_campaign: null,
      utm_content: null,
      referrer: null,
      ip_hash: null,
      consent_at: created,
      consent_version: '2026-12-v3',
      marketing_opt_in: true,
      wants_promoter: true,
      promoter_status: 'approved',
      promoter_reviewed_at: null,
      promoter_welcome_sent_at: null,
      last_moved_up_email_at: null,
      created_at: created,
    };
    const names = d1Tables().get('waitlist_entries')!.map((c: { name: string }) => c.name);
    db.exec(insertSql('waitlist_entries', names, pgRow));
    const back = db.prepare('SELECT * FROM waitlist_entries').get() as Record<string, unknown>;
    expect(back).toMatchObject({ id: pgRow.id, name: "Ana d'Ornelas", created_at: created.getTime(), confirmed_at: created.getTime(), flagged: 0, marketing_opt_in: 1, wants_promoter: 1 });
    expect(JSON.parse(back.pending_update as string)).toEqual(pgRow.pending_update);
  });
});
