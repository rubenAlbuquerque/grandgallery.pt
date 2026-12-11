/** Public display name for the promoter ranking: "Ana Rita Silva" → "Ana S." · "ana" → "Ana" */
export function shortName(full: string): string {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '-';
  const cap = (s: string) => s.charAt(0).toLocaleUpperCase('pt-PT') + s.slice(1);
  const first = cap(parts[0]!.slice(0, 20));
  return parts.length > 1 ? `${first} ${parts[parts.length - 1]!.charAt(0).toLocaleUpperCase('pt-PT')}.` : first;
}
