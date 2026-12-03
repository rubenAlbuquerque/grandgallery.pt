import { en, type Dict } from './en';
import { pt } from './pt';

export type Locale = 'en' | 'pt';
export const locales: Locale[] = ['en', 'pt'];
const dicts: Record<Locale, Dict> = { en, pt };

export function dict(locale: Locale): Dict {
  return dicts[locale] ?? en;
}

export function asLocale(value: string | undefined | null): Locale {
  return value === 'pt' ? 'pt' : 'en';
}

/** Simple `{key}` interpolation. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}

/** Localized path. EN has no prefix, PT lives under /pt. */
export function path(locale: Locale, p = '/'): string {
  const clean = p.startsWith('/') ? p : `/${p}`;
  return locale === 'pt' ? (clean === '/' ? '/pt/' : `/pt${clean}`) : clean;
}

/** Same page in the other locale. */
export function alternatePath(pathname: string, target: Locale): string {
  const base = pathname.replace(/^\/pt(\/|$)/, '/');
  return path(target, base);
}
