/**
 * Photo library: every file in src/assets/photos is available by its file name (without extension),
 * e.g. `photo('pexels-787961')`. Sources and licences are listed in MEDIA_CREDITS.md.
 */
const files = import.meta.glob<{ default: ImageMetadata }>('/src/assets/photos/*.{webp,jpg,jpeg,png}', { eager: true });

const byKey = new Map(Object.entries(files).map(([p, m]) => [p.split('/').pop()!.replace(/\.[^.]+$/, ''), m.default]));

export function photo(key: string): ImageMetadata {
  const img = byKey.get(key);
  if (!img) throw new Error(`[photos] missing src/assets/photos/${key}.*`);
  return img;
}
