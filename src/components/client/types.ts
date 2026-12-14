/**
 * Props of the guest page tabs (src/components/client/). Today src/views/ClientPage.astro passes
 * `emptyClientData`; prompt 2 fills the same shapes from the database, without touching the look.
 * Dates are ISO strings (UTC); the page shows them in Lisbon time. Amounts are in cents.
 */
import type { Locale } from '@/i18n';

export type ISODate = string;

/** Tab keys, in display order. The key is also the URL hash (#wallet); `ticket` has no hash. */
export const CLIENT_TABS = ['ticket', 'wallet', 'livecam', 'jukebox', 'feedback'] as const;
export type ClientTab = (typeof CLIENT_TABS)[number];

/** Shared by every tab. */
export interface TabBase {
  locale: Locale;
  /** The admin is looking (own === false): every control is disabled. */
  readOnly: boolean;
}

// ---------- Wallet ----------
/** One scan of the guest's code at the bar. */
export interface Stamp {
  at: ISODate;
}
/** A free drink earned by filling the card. */
export interface Reward {
  id: string;
  earnedAt: ISODate;
  /** null = still to collect. */
  redeemedAt: ISODate | null;
}

// ---------- Live Cam ----------
export type SubmissionStatus = 'pending' | 'approved' | 'onScreen' | 'rejected';
export interface Submission {
  id: string;
  kind: 'photo' | 'video';
  createdAt: ISODate;
  status: SubmissionStatus;
  /** Small preview image, if there is one. */
  thumbUrl?: string | null;
}

// ---------- Jukebox ----------
export interface Song {
  id: string;
  title: string;
  artist: string;
  coverUrl?: string | null;
}
export interface QueueItem {
  position: number;
  song: Song;
  /** First name of the guest who asked for it. */
  firstName: string;
  amountCents: number;
}
export type RequestStatus = 'pending' | 'accepted' | 'rejected' | 'played';
export interface SongRequest {
  id: string;
  song: Song;
  createdAt: ISODate;
  status: RequestStatus;
  amountCents: number;
  dedication?: string | null;
}

// ---------- tab props ----------
export interface TicketTabProps extends TabBase {
  /** Page title shown above the pass: "Your seat, <first name>." (or the ?welcome / ?updated / ?already heading). */
  title: string;
  /** "Your new details replaced the old ones" instead of the usual text (?updated). */
  updated: boolean;
  /** QR code (SVG markup) and formatted guest code. */
  qr: string;
  code: string;
  /** Time the guest's code was read at the door; null = not yet (the line stays hidden). */
  checkedInAt: ISODate | null;
}
export interface WalletTabProps extends TabBase {
  /** Every bar scan, oldest first. The card shows stamps.length % stampsPerReward. */
  stamps: Stamp[];
  rewards: Reward[];
  /** Apple / Google Wallet passes can be added (false: buttons disabled, "Available soon"). */
  passesEnabled: boolean;
}
export interface LiveCamTabProps extends TabBase {
  /** Sending is open (the night of the chapter). */
  enabled: boolean;
  submissions: Submission[];
}
export interface JukeboxTabProps extends TabBase {
  /** Searching and requesting is open (the night of the chapter). */
  enabled: boolean;
  /** Search results to show (prompt 2 fills these from the search endpoint). */
  results: Song[];
  queue: QueueItem[];
  requests: SongRequest[];
}
export interface FeedbackTabProps extends TabBase {
  enabled: boolean;
}

/** Everything the page needs beyond the guest entry: one object, so prompt 2 swaps it in one place. */
export interface ClientPageData {
  checkedInAt: ISODate | null;
  wallet: { stamps: Stamp[]; rewards: Reward[]; passesEnabled: boolean };
  liveCam: { enabled: boolean; submissions: Submission[] };
  jukebox: { enabled: boolean; results: Song[]; queue: QueueItem[]; requests: SongRequest[] };
  feedback: { enabled: boolean };
}

/** Before the first chapter: nothing yet, night features off, feedback form on (visual only). */
export const emptyClientData: ClientPageData = {
  checkedInAt: null,
  wallet: { stamps: [], rewards: [], passesEnabled: false },
  liveCam: { enabled: false, submissions: [] },
  jukebox: { enabled: false, results: [], queue: [], requests: [] },
  feedback: { enabled: true },
};
