// Pure helpers (no Astro imports): used by the form in the browser and by the unit tests.

/** ISO 3166 code → international dialling code (no "+"). Names come from Intl.DisplayNames in the page language. */
const RAW =
  'AF93 AL355 DZ213 AS1684 AD376 AO244 AI1264 AG1268 AR54 AM374 AW297 AU61 AT43 AZ994 BS1242 BH973 BD880 BB1246 BY375 BE32 ' +
  'BZ501 BJ229 BM1441 BT975 BO591 BA387 BW267 BR55 VG1284 BN673 BG359 BF226 BI257 KH855 CM237 CA1 CV238 KY1345 CF236 TD235 ' +
  'CL56 CN86 CO57 KM269 CG242 CD243 CK682 CR506 CI225 HR385 CU53 CW599 CY357 CZ420 DK45 DJ253 DM1767 DO1809 EC593 EG20 ' +
  'SV503 GQ240 ER291 EE372 SZ268 ET251 FK500 FO298 FJ679 FI358 FR33 GF594 PF689 GA241 GM220 GE995 DE49 GH233 GI350 GR30 ' +
  'GL299 GD1473 GP590 GU1671 GT502 GG44 GN224 GW245 GY592 HT509 HN504 HK852 HU36 IS354 IN91 ID62 IR98 IQ964 IE353 IM44 ' +
  'IL972 IT39 JM1876 JP81 JE44 JO962 KZ7 KE254 KI686 XK383 KW965 KG996 LA856 LV371 LB961 LS266 LR231 LY218 LI423 LT370 ' +
  'LU352 MO853 MG261 MW265 MY60 MV960 ML223 MT356 MH692 MQ596 MR222 MU230 YT262 MX52 FM691 MD373 MC377 MN976 ME382 MS1664 ' +
  'MA212 MZ258 MM95 NA264 NR674 NP977 NL31 NC687 NZ64 NI505 NE227 NG234 KP850 MK389 NO47 OM968 PK92 PW680 PS970 PA507 ' +
  'PG675 PY595 PE51 PH63 PL48 PT351 PR1787 QA974 RE262 RO40 RU7 RW250 KN1869 LC1758 VC1784 WS685 SM378 ST239 SA966 SN221 ' +
  'RS381 SC248 SL232 SG65 SX1721 SK421 SI386 SB677 SO252 ZA27 KR82 SS211 ES34 LK94 SD249 SR597 SE46 CH41 SY963 TW886 ' +
  'TJ992 TZ255 TH66 TL670 TG228 TO676 TT1868 TN216 TR90 TM993 TC1649 TV688 UG256 UA380 AE971 GB44 US1 UY598 UZ998 VU678 ' +
  'VA39 VE58 VN84 VI1340 YE967 ZM260 ZW263';

export const DIAL: Record<string, string> = Object.fromEntries(RAW.split(' ').map((x) => [x.slice(0, 2), x.slice(2)]));
export const DEFAULT_COUNTRY = 'PT';

/** Shown first, in this order (the audience: Portugal, then the usual visitors); the rest follow alphabetically. */
const TOP = ['PT', 'BR', 'ES', 'FR', 'GB', 'IT', 'DE', 'NL', 'CH', 'US', 'AO', 'CV', 'MZ'];

/** Countries for the dropdown, with names in the page language. */
export function countryOptions(locale: string): { code: string; dial: string; name: string }[] {
  let names: Intl.DisplayNames | undefined;
  try {
    names = new Intl.DisplayNames([locale === 'pt' ? 'pt-PT' : 'en'], { type: 'region' });
  } catch {
    /* very old browser: fall back to the ISO code */
  }
  const all = Object.entries(DIAL).map(([code, dial]) => ({ code, dial, name: names?.of(code) ?? code }));
  const top = TOP.map((c) => all.find((x) => x.code === c)!);
  const rest = all.filter((x) => !TOP.includes(x.code)).sort((a, b) => a.name.localeCompare(b.name, locale));
  return [...top, ...rest];
}

/** Countries whose national numbers keep the leading 0 after the country code. */
const KEEP_ZERO = new Set(['IT', 'SM', 'VA']);

/**
 * Joins the chosen country and what the person typed into "+351 912345678".
 * - Something already international ("+44…", "0044…") is kept as typed (autofill and paste do this).
 * - A national trunk 0 is dropped ("07700…" in the UK → "+44 7700…"), except where it belongs to the number.
 * Returns null when it can't be a phone number. Portugal is checked strictly: 9 digits, starting with 2 or 9.
 */
export function buildPhone(country: string, input: string): string | null {
  const typed = input.trim();
  if (!typed) return null;
  if (/[^\d\s()+.-]/.test(typed)) return null;
  const digits = typed.replace(/\D/g, '');

  if (typed.startsWith('+') || typed.startsWith('00')) {
    const intl = typed.startsWith('+') ? digits : digits.slice(2);
    if (intl.length < 8 || intl.length > 15) return null;
    if (intl.startsWith('351')) return /^351[29]\d{8}$/.test(intl) ? `+351 ${intl.slice(3)}` : null;
    return `+${intl}`;
  }

  const dial = DIAL[country] ?? DIAL[DEFAULT_COUNTRY]!;
  if (country === 'PT') return /^[29]\d{8}$/.test(digits) ? `+351 ${digits}` : null;
  const national = KEEP_ZERO.has(country) ? digits : digits.replace(/^0/, '');
  if (national.length < 4 || dial.length + national.length > 15) return null;
  return `+${dial} ${national}`;
}
