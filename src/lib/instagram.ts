// Pure helpers (no Astro imports) so they can be unit-tested and used by the form and the API.

/** Instagram usernames: letters, numbers, dots and underscores; up to 30; no leading/trailing or double dot. */
const HANDLE_RE = /^(?!\.)(?!.*\.\.)(?!.*\.$)[a-z0-9._]{1,30}$/;

/**
 * Accepts what people actually type or paste — "@ana.silva", "ana.silva",
 * "instagram.com/ana.silva", "https://www.instagram.com/ana.silva/?hl=pt" —
 * and returns the bare lowercase username, or null if it isn't a valid one.
 */
export function normalizeInstagram(input: string | null | undefined): string | null {
  let s = (input ?? '').trim().toLowerCase();
  if (!s) return null;
  const url = s.match(/^(?:https?:\/\/)?(?:www\.|m\.)?(?:instagram\.com|instagr\.am)\/([^/?#\s]+)/);
  if (url) s = url[1]!;
  s = s.replace(/^@/, '');
  return HANDLE_RE.test(s) ? s : null;
}

export const instagramUrl = (handle: string) => `https://www.instagram.com/${encodeURIComponent(handle)}/`;
