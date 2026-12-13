import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';

/**
 * Cloudflare D1 (SQLite). Types as stored:
 *   ids          text, random UUIDs drawn by the app (crypto.randomUUID)
 *   timestamps   integer, milliseconds since 1970 (UTC); Drizzle reads and writes them as Date
 *   booleans     integer 0/1; Drizzle reads and writes them as boolean
 *   JSON         text; Drizzle parses it
 * Defaults are drawn in the app ($defaultFn), not by the database: every insert goes through Drizzle.
 */
const id = () => text('id').primaryKey().$defaultFn(() => crypto.randomUUID());
const ts = (name: string) => integer(name, { mode: 'timestamp_ms' });
const createdAt = () => ts('created_at').notNull().$defaultFn(() => new Date());
const bool = (name: string) => integer(name, { mode: 'boolean' });

/** 12 hex characters, e.g. "a3f91c2b77de" (the guest page /cliente/<client_code> and the QR). */
export const newClientCode = () => {
  const b = new Uint8Array(6);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
};

/**
 * Every column of this table is also a column of the Google Sheet, with the same name and in this order
 * (src/lib/sheets-core.ts reads them from here). Add or remove a column here and the sheet follows.
 * The guest page URL /cliente/<client_code> and the promoter URL /promotor/<ref_code> use these two codes.
 */
export const waitlistEntries = sqliteTable(
  'waitlist_entries',
  {
    id: id(),
    email: text('email').notNull(), // normalized, used for uniqueness
    emailRaw: text('email_raw').notNull(), // as typed, used for sending
    name: text('name').notNull(),
    phone: text('phone'),
    instagram: text('instagram'), // bare username, lowercase; only kept for promoter applications
    favoriteChapter: text('favorite_chapter'),
    locale: text('locale').notNull().default('en'),
    refCode: text('ref_code').notNull(),
    // Guest page /cliente/<client_code> and the QR code. Random and private (unlike ref_code, which promoters share).
    clientCode: text('client_code').notNull().$defaultFn(newClientCode),
    // A new signup with an email already on the list: the new details wait here and replace the old ones
    // only when the owner of the email clicks the confirmation link (nobody can overwrite someone else's phone).
    pendingUpdate: text('pending_update', { mode: 'json' }),
    referredBy: text('referred_by'),
    status: text('status').notNull().default('pending'), // pending | confirmed | unsubscribed
    confirmedAt: ts('confirmed_at'),
    flagged: bool('flagged').notNull().default(false), // possible self-referral, excluded from boosts until reviewed
    utmSource: text('utm_source'),
    utmMedium: text('utm_medium'),
    utmCampaign: text('utm_campaign'),
    utmContent: text('utm_content'),
    referrer: text('referrer'),
    ipHash: text('ip_hash'),
    consentAt: ts('consent_at').notNull(),
    consentVersion: text('consent_version').notNull(),
    marketingOptIn: bool('marketing_opt_in').notNull().default(false),
    wantsPromoter: bool('wants_promoter').notNull().default(false),
    // Admin review of promoter applications: null = not reviewed yet | approved | rejected
    promoterStatus: text('promoter_status'),
    promoterReviewedAt: ts('promoter_reviewed_at'),
    promoterWelcomeSentAt: ts('promoter_welcome_sent_at'), // set once: never send the promoter email twice
    lastMovedUpEmailAt: ts('last_moved_up_email_at'),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex('waitlist_email_uq').on(t.email),
    uniqueIndex('waitlist_ref_code_uq').on(t.refCode),
    uniqueIndex('waitlist_client_code_uq').on(t.clientCode),
    index('waitlist_referred_by_idx').on(t.referredBy),
    index('waitlist_status_idx').on(t.status),
    // Admin charts read only the period shown (src/lib/admin-stats.ts).
    index('waitlist_created_idx').on(t.createdAt),
    index('waitlist_confirmed_idx').on(t.confirmedAt),
  ],
);

/** One-time tokens: email confirmation, guest magic links and admin magic links. Stored hashed. */
export const tokens = sqliteTable(
  'tokens',
  {
    id: id(),
    tokenHash: text('token_hash').notNull(),
    purpose: text('purpose').notNull(), // confirm | guest_login | admin_login
    entryId: text('entry_id'),
    expiresAt: ts('expires_at').notNull(),
    usedAt: ts('used_at'),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('tokens_hash_uq').on(t.tokenHash), index('tokens_entry_idx').on(t.entryId)],
);

/**
 * Tickets bought through a promoter's link: one row per ticket. Filled by the ticketing integration
 * (Shotgun, Phase 3); until then it stays empty and promoters show 0 tickets.
 */
export const ticketSales = sqliteTable(
  'ticket_sales',
  {
    id: id(),
    promoterId: text('promoter_id').notNull(), // waitlist_entries.id of the promoter
    chapter: text('chapter').notNull(), // chapter slug (one party)
    lot: text('lot').notNull(), // promoterProgram.lots[].key
    commissionCents: integer('commission_cents').notNull(), // frozen at sale time
    orderRef: text('order_ref').notNull(), // ticketing order/ticket id: makes imports idempotent
    refunded: bool('refunded').notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('ticket_sales_order_uq').on(t.orderRef), index('ticket_sales_promoter_idx').on(t.promoterId, t.chapter)],
);

/** Fixed-window rate limiting. */
export const rateLimits = sqliteTable('rate_limits', {
  key: text('key').primaryKey(),
  count: integer('count').notNull().default(0),
  windowStart: ts('window_start').notNull(),
});

/** Audit trail for admin actions and sensitive events. */
export const auditLog = sqliteTable('audit_log', {
  id: id(),
  actor: text('actor').notNull(),
  action: text('action').notNull(),
  detail: text('detail'),
  createdAt: createdAt(),
});

/**
 * Account passwords (guests and promoters), one per waitlist entry. A table of its own, not a column of
 * waitlist_entries: that table is copied whole to Google Sheets and to the admin CSV, and a password hash
 * must never end up there. Stored as a keyed hash (src/lib/password.ts); the password itself is only
 * ever in the email that sends it.
 */
export const passwords = sqliteTable('passwords', {
  entryId: text('entry_id').primaryKey(), // waitlist_entries.id
  hash: text('hash').notNull(),
  updatedAt: ts('updated_at').notNull().$defaultFn(() => new Date()),
});

/**
 * People who opened a promoter's link (/w/<ref code>): one row per promoter and visitor, so each person counts once.
 * visitor_hash is a keyed hash of IP + browser (never stored in clear). Bots and link previews are not counted.
 */
export const linkVisits = sqliteTable(
  'link_visits',
  {
    id: id(),
    promoterId: text('promoter_id').notNull(), // waitlist_entries.id of the promoter
    visitorHash: text('visitor_hash').notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('link_visits_promoter_visitor_uq').on(t.promoterId, t.visitorHash), index('link_visits_created_idx').on(t.createdAt)],
);

/**
 * Site visitors, for the admin charts: one row per visitor, day and page (home | waitlist | other).
 * No cookies and nothing stored on the visitor's device: visitor_hash is a keyed hash of IP + browser + day,
 * so the same person counts once a day and cannot be followed from one day to the next.
 * Sent by the public pages (src/scripts/site.ts → /api/visit). Bots are not counted.
 */
export const siteVisits = sqliteTable(
  'site_visits',
  {
    id: id(),
    day: text('day').notNull(), // YYYY-MM-DD, Lisbon time
    visitorHash: text('visitor_hash').notNull(),
    page: text('page').notNull(),
    source: text('source'), // utm_source, "promotor", the referring site, or null (direct)
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('site_visits_day_visitor_page_uq').on(t.day, t.visitorHash, t.page), index('site_visits_created_idx').on(t.createdAt)],
);
