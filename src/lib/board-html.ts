// Pure HTML builders for the live ranking of the promoters area: used by the page (first render, on the server)
// and by its script (refresh every 15 s, in the browser), so both always look the same.

/** photo: URL of the promoter's photo (src/pages/api/avatar/[ref].ts), which may 404: the initials show then. */
export type BoardRow = { rank: number; name: string; photo?: string | null; tickets: number; friends: number; me: boolean };
export type BoardLabels = { you: string; leader: string; freeSpot: string; tickets: string; friends: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const medal = (r: number) => (r === 1 ? 'bg-gold text-on-gold' : r === 2 ? 'bg-cream/80 text-on-cream' : r === 3 ? 'bg-[#b0794b] text-on-cream' : 'bg-surface-high text-muted');

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

/**
 * Round photo with the rank as a small badge. The initials sit underneath the photo: when there is no photo
 * (the request 404s) the <img> removes itself and they show. size: Tailwind size classes.
 */
export function avatarHtml(r: Pick<BoardRow, 'rank' | 'name' | 'photo'>, size = 'h-12 w-12 text-sm', badge = true): string {
  const img = r.photo ? `<img src="${esc(r.photo)}" alt="" loading="lazy" decoding="async" class="absolute inset-0 h-full w-full rounded-full object-cover" onerror="this.remove()">` : '';
  return `<span class="relative inline-grid ${size} shrink-0 place-items-center rounded-full border border-outline-subtle bg-gradient-to-br from-surface-high to-surface font-semibold text-cream" aria-hidden="true">${esc(initials(r.name))}${img}${badge ? `<span class="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full text-[0.65rem] font-bold ring-2 ring-surface ${medal(r.rank)}">${r.rank}</span>` : ''}</span>`;
}

/** Five cards, best seller first; empty places are shown as free spots. */
export function top5Html(rows: BoardRow[], l: BoardLabels): string {
  const cards = rows.slice(0, 5).map((r) => {
    const lead = r.rank === 1 && r.tickets > 0;
    // Phone: one compact line (rank · name · tickets). From sm up: a card.
    return `<li class="relative flex items-center gap-3 rounded-md border p-4 sm:flex-col sm:items-stretch sm:gap-0 sm:p-5 ${lead ? 'border-gold/70 bg-gradient-to-b from-gold/15 to-surface-card' : r.me ? 'border-crimson bg-crimson-soft' : 'border-outline-subtle bg-surface-card'}">
      <div class="flex shrink-0 items-center justify-between gap-2">
        ${avatarHtml(r, 'h-10 w-10 text-xs sm:h-14 sm:w-14 sm:text-base')}
        ${lead ? `<span class="hidden rounded-sm bg-gold px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wider text-on-gold sm:inline">${esc(l.leader)}</span>` : ''}
      </div>
      <p class="min-w-0 flex-1 truncate text-base font-semibold text-cream sm:mt-4">${esc(r.name)}${r.me ? ` <span class="text-xs font-normal text-on-crimson-soft">(${esc(l.you)})</span>` : ''}</p>
      <p class="shrink-0 text-right sm:mt-3 sm:text-left"><span class="display text-3xl text-cream sm:text-4xl">${r.tickets}</span> <span class="text-xs uppercase tracking-wider text-muted">${esc(l.tickets)}</span></p>
      <p class="mt-1 hidden text-xs text-muted sm:block">${r.friends} ${esc(l.friends.toLowerCase())}</p>
    </li>`;
  });
  for (let i = cards.length; i < 5; i++) {
    cards.push(`<li class="flex items-center gap-3 rounded-md border border-dashed border-outline-subtle p-4 sm:flex-col sm:items-start sm:justify-between sm:gap-0 sm:p-5">
      <span class="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-dashed border-outline-subtle text-sm text-muted/60 sm:h-14 sm:w-14">${i + 1}</span>
      <p class="text-sm text-muted/60 sm:mt-6">${esc(l.freeSpot)}</p>
    </li>`);
  }
  return cards.join('');
}

/** One table row per promoter (all of them), the viewer's own row highlighted. */
export function rowsHtml(rows: BoardRow[], l: BoardLabels): string {
  return rows
    .map(
      (r) => `<tr class="border-t border-outline-subtle ${r.me ? 'bg-crimson-soft' : ''}">
        <td class="py-3 pl-5 pr-3"><span class="grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${medal(r.rank)}">${r.rank}</span></td>
        <td class="py-3 text-sm text-cream"><span class="flex items-center gap-3">${avatarHtml(r, 'h-8 w-8 text-[0.65rem]', false)}<span class="min-w-0 truncate">${esc(r.name)}${r.me ? ` <span class="ml-1 text-xs text-on-crimson-soft">(${esc(l.you)})</span>` : ''}</span></span></td>
        <td class="py-3 text-right font-semibold text-cream">${r.tickets}</td>
        <td class="py-3 pl-3 pr-5 text-right text-muted">${r.friends}</td>
      </tr>`,
    )
    .join('');
}
