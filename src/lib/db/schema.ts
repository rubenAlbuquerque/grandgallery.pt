import { pgTable, text, timestamp, boolean, integer, uuid, index, uniqueIndex } from 'drizzle-orm/pg-core';

export const waitlistEntries = pgTable(
  'waitlist_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: text('email').notNull(), // normalized, used for uniqueness
    emailRaw: text('email_raw').notNull(), // as typed, used for sending
    name: text('name').notNull(),
    phone: text('phone'),
    instagram: text('instagram'), // bare username, lowercase; only kept for promoter applications
    zone: text('zone'), // legacy: no longer collected
    ageRange: text('age_range'), // legacy: no longer collected
    favoriteChapter: text('favorite_chapter'),
    locale: text('locale').notNull().default('en'),
    refCode: text('ref_code').notNull(),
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
