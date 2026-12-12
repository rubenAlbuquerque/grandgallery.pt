import { sql } from 'drizzle-orm';
import { pgTable, text, timestamp, boolean, integer, uuid, jsonb, index, uniqueIndex } from 'drizzle-orm/pg-core';

/**
 * Every column of this table is also a column of the Google Sheet, with the same name and in this order
 * (src/lib/sheets-core.ts reads them from here). Add or remove a column here and the sheet follows.
 * The guest page URL /cliente/<client_code> and the promoter URL /promotor/<ref_code> use these two codes.
 */
export const waitlistEntries = pgTable(
  'waitlist_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: text('email').notNull(), // normalized, used for uniqueness
    emailRaw: text('email_raw').notNull(), // as typed, used for sending
    name: text('name').notNull(),
    phone: text('phone'),
    instagram: text('instagram'), // bare username, lowercase; only kept for promoter applications
    favoriteChapter: text('favorite_chapter'),
    locale: text('locale').notNull().default('en'),
    refCode: text('ref_code').notNull(),
    // Guest page /cliente/<client_code> and the QR code. Random and private (unlike ref_code, which promoters share).
    clientCode: text('client_code').notNull().default(sql`substr(md5(random()::text || clock_timestamp()::text), 1, 12)`),
    // A new signup with an email already on the list: the new details wait here and replace the old ones
    // only when the owner of the email clicks the confirmation link (nobody can overwrite someone else's phone).
    pendingUpdate: jsonb('pending_update'),
    referredBy: uuid('referred_by'),
    status: text('status').notNull().default('pending'), // pending | confirmed | unsubscribed
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    flagged: boolean('flagged').notNull().default(false), // possible self-referral, excluded from boosts until reviewed
    utmSource: text('utm_source'),
    utmMedium: text('utm_medium'),
    utmCampaign: text('utm_campaign'),
    utmContent: text('utm_content'),
    referrer: text('referrer'),
    ipHash: text('ip_hash'),
    consentAt: timestamp('consent_at', { withTimezone: true }).notNull(),
    consentVersion: text('consent_version').notNull(),
    marketingOptIn: boolean('marketing_opt_in').notNull().default(false),
    wantsPromoter: boolean('wants_promoter').notNull().default(false),
    // Admin review of promoter applications: null = not reviewed yet | approved | rejected
    promoterStatus: text('promoter_status'),
    promoterReviewedAt: timestamp('promoter_reviewed_at', { withTimezone: true }),
    promoterWelcomeSentAt: timestamp('promoter_welcome_sent_at', { withTimezone: true }), // set once: never send the promoter email twice
    lastMovedUpEmailAt: timestamp('last_moved_up_email_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('waitlist_email_uq').on(t.email),
    uniqueIndex('waitlist_ref_code_uq').on(t.refCode),
    uniqueIndex('waitlist_client_code_uq').on(t.clientCode),
    index('waitlist_referred_by_idx').on(t.referredBy),
    index('waitlist_status_idx').on(t.status),
  ],
);

/** One-time tokens: email confirmation, guest magic links and admin magic links. Stored hashed. */
export const tokens = pgTable(
  'tokens',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tokenHash: text('token_hash').notNull(),
    purpose: text('purpose').notNull(), // confirm | guest_login | admin_login
    entryId: uuid('entry_id'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('tokens_hash_uq').on(t.tokenHash)],
);

/**
 * Tickets bought through a promoter's link: one row per ticket. Filled by the ticketing integration
 * (Shotgun, Phase 3); until then it stays empty and promoters show 0 tickets.
 */
export const ticketSales = pgTable(
  'ticket_sales',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    promoterId: uuid('promoter_id').notNull(), // waitlist_entries.id of the promoter
    chapter: text('chapter').notNull(), // chapter slug (one party)
    lot: text('lot').notNull(), // promoterProgram.lots[].key
    commissionCents: integer('commission_cents').notNull(), // frozen at sale time
    orderRef: text('order_ref').notNull(), // ticketing order/ticket id: makes imports idempotent
    refunded: boolean('refunded').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('ticket_sales_order_uq').on(t.orderRef), index('ticket_sales_promoter_idx').on(t.promoterId, t.chapter)],
);

/** Fixed-window rate limiting. */
export const rateLimits = pgTable('rate_limits', {
  key: text('key').primaryKey(),
  count: integer('count').notNull().default(0),
  windowStart: timestamp('window_start', { withTimezone: true }).notNull(),
});

/** Audit trail for admin actions and sensitive events. */
export const auditLog = pgTable('audit_log', {
  id: uuid('id').primaryKey().defaultRandom(),
  actor: text('actor').notNull(),
  action: text('action').notNull(),
  detail: text('detail'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Account passwords (guests and promoters), one per waitlist entry. A table of its own, not a column of
 * waitlist_entries: that table is copied whole to Google Sheets and to the admin CSV, and a password hash
 * must never end up there. Stored as a scrypt hash (src/lib/password.ts); the password itself is only
 * ever in the email that sends it.
 */
export const passwords = pgTable('passwords', {
  entryId: uuid('entry_id').primaryKey(), // waitlist_entries.id
  hash: text('hash').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/**
 * People who opened a promoter's link (/w/<ref code>): one row per promoter and visitor, so each person counts once.
 * visitor_hash is a keyed hash of IP + browser (never stored in clear). Bots and link previews are not counted.
 */
export const linkVisits = pgTable(
  'link_visits',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    promoterId: uuid('promoter_id').notNull(), // waitlist_entries.id of the promoter
    visitorHash: text('visitor_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('link_visits_promoter_visitor_uq').on(t.promoterId, t.visitorHash)],
);

/**
 * Site visitors, for the admin charts: one row per visitor, day and page (home | waitlist | other).
 * No cookies and nothing stored on the visitor's device: visitor_hash is a keyed hash of IP + browser + day,
 * so the same person counts once a day and cannot be followed from one day to the next.
 * Sent by the public pages (src/scripts/site.ts → /api/visit). Bots are not counted.
 */
export const siteVisits = pgTable(
  'site_visits',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    day: text('day').notNull(), // YYYY-MM-DD, Lisbon time
    visitorHash: text('visitor_hash').notNull(),
    page: text('page').notNull(),
    source: text('source'), // utm_source, "promotor", the referring site, or null (direct)
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('site_visits_day_visitor_page_uq').on(t.day, t.visitorHash, t.page), index('site_visits_created_idx').on(t.createdAt)],
);
