/**
 * Sample data to see the guest page tabs filled in: 3 of 5 stamps, one reward to collect, a post in each
 * state, a queue of 4 requests, check-in done. Development only: ClientPage imports this file when
 * import.meta.env.DEV is true and the URL has ?demo, so it never reaches the production build.
 * Song titles and names are placeholders, not real data.
 */
import type { ClientPageData, Song } from './types';

/** Today at HH:MM, Lisbon time (winter: UTC+0), so the times read like one night. */
const at = (hhmm: string, dayOffset = 0) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + dayOffset);
  return `${d.toISOString().slice(0, 10)}T${hhmm}:00Z`;
};

const song = (n: number): Song => ({ id: `demo-${n}`, title: `Demo track ${n}`, artist: `Demo artist ${n}`, coverUrl: null });

export const demoData: ClientPageData = {
  checkedInAt: at('22:47'),
  wallet: {
    // 8 scans: one full card (5) → one reward, then 3 on the current card.
    stamps: ['23:05', '23:31', '23:58', '00:20', '00:44', '01:10', '01:36', '02:02'].map((t, i) => ({ at: at(t, i > 2 ? 1 : 0) })),
    rewards: [{ id: 'demo-reward-1', earnedAt: at('00:44', 1), redeemedAt: null }],
    passesEnabled: false,
  },
  liveCam: {
    enabled: true,
    submissions: [
      { id: 'demo-s1', kind: 'photo', createdAt: at('23:12'), status: 'onScreen' },
      { id: 'demo-s2', kind: 'video', createdAt: at('23:40'), status: 'approved' },
      { id: 'demo-s3', kind: 'photo', createdAt: at('00:05', 1), status: 'rejected' },
      { id: 'demo-s4', kind: 'video', createdAt: at('00:31', 1), status: 'pending' },
    ],
  },
  jukebox: {
    enabled: true,
    results: [song(5), song(6), song(7)],
    queue: [
      { position: 1, song: song(1), firstName: 'Ana', amountCents: 1500 },
      { position: 2, song: song(2), firstName: 'Rui', amountCents: 1000 },
      { position: 3, song: song(3), firstName: 'Marta', amountCents: 800 },
      { position: 4, song: song(4), firstName: 'Tiago', amountCents: 500 },
    ],
    requests: [
      { id: 'demo-r1', song: song(3), createdAt: at('23:50'), status: 'accepted', amountCents: 800, dedication: 'For the table by the stage.' },
      { id: 'demo-r2', song: song(8), createdAt: at('23:20'), status: 'played', amountCents: 500 },
      { id: 'demo-r3', song: song(9), createdAt: at('00:15', 1), status: 'pending', amountCents: 500 },
      { id: 'demo-r4', song: song(10), createdAt: at('22:58'), status: 'rejected', amountCents: 500 },
    ],
  },
  feedback: { enabled: true },
};
