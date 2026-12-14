import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Dict } from '@/i18n/en';
import { instagramUrl, normalizeInstagram } from '@/lib/instagram';
import { site } from '@/config/site';
import { buildPhone, countryOptions, DEFAULT_COUNTRY, DIAL } from '@/lib/phone';
import { mailboxFor } from '@/lib/mailbox';

type Props = {
  locale: 'en' | 'pt';
  t: Dict['waitlist'];
  /** Chapter the list is for; `?chapter=` in the URL overrides it (attribution only). */
  defaultChapter: string;
  privacyHref: string;
};


function readAttribution() {
  const q = new URLSearchParams(location.search);
  let ref = q.get('ref') ?? '';
  if (!ref) {
    const m = document.cookie.match(/(?:^|; )gg_ref=([a-z0-9]{4,16})/);
    ref = m?.[1] ?? '';
  }
  return {
    ref,
    utm: { source: q.get('utm_source') ?? '', medium: q.get('utm_medium') ?? '', campaign: q.get('utm_campaign') ?? '', content: q.get('utm_content') ?? '' },
    referrer: document.referrer && !document.referrer.startsWith(location.origin) ? document.referrer : '',
  };
}

const track = (event: string, props?: Record<string, string>) => {
  try {
    const w = window as unknown as { plausible?: (e: string, o?: object) => void; gtag?: (...args: unknown[]) => void };
    w.plausible?.(event, props ? { props } : undefined);
    w.gtag?.('event', event, props ?? {});
  } catch {
    /* ignore */
  }
};

type Problem = 'missing' | 'invalid';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function WaitlistForm({ locale, t, defaultChapter, privacyHref }: Props) {
  const f = t.form;
  const r = t.rules;
  const [promoter, setPromoter] = useState(false);
  const [igRaw, setIgRaw] = useState('');
  const igHandle = normalizeInstagram(igRaw);
  // Shown while typing; a trailing dot is allowed so "ana." on the way to "ana.silva" doesn't flash an error.
  const igBadLive = !!igRaw.trim() && !normalizeInstagram(igRaw.replace(/\.$/, ''));
  const [country, setCountry] = useState(DEFAULT_COUNTRY);
  // Controlled so the button stays disabled until every required field is filled in.
  const [name, setName] = useState('');
  const [emailVal, setEmailVal] = useState('');
  const [phoneVal, setPhoneVal] = useState('');
  const [ageOk, setAgeOk] = useState(false);
  const [consentOk, setConsentOk] = useState(false);
  // Built in the browser only: country names come from Intl, which may differ between Node and the browser.
  const [countries, setCountries] = useState<ReturnType<typeof countryOptions>>([]);
  useEffect(() => setCountries(countryOptions(locale)), [locale]);
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  // Until React is running, the server-rendered button stays disabled: otherwise the browser would submit the
  // form natively, reloading the page with the name, email and phone in the URL.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [invalid, setInvalid] = useState<Record<string, Problem>>({});
  const doneRef = useRef<HTMLDivElement>(null);
  const chapter = useRef(defaultChapter);

  useEffect(() => {
    const q = new URLSearchParams(location.search).get('chapter');
    if (q && /^[a-z0-9-]{2,40}$/.test(q)) chapter.current = q;
    track('waitlist_view');
  }, []);

  useEffect(() => {
    if (state !== 'done') return;
    doneRef.current?.focus();
    // Pulse to confirm on the same success surface (Doherty-budget animation via CSS).
    const el = doneRef.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.classList.add('ui-confirm');
    const done = () => el.classList.remove('ui-confirm');
    el.addEventListener('animationend', done, { once: true });
  }, [state]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    // 'missing' = empty required field, 'invalid' = filled in but wrong. Keys in page order: the first one gets focus.
    const bad: Record<string, Problem> = {};
    const email = String(data.get('email') ?? '').trim();
    const phoneTyped = String(data.get('phone') ?? '').trim();
    const phone = buildPhone(country, phoneTyped); // "+351 912345678"
    const instagramRaw = String(data.get('instagram') ?? '').trim();
    const instagram = promoter ? normalizeInstagram(instagramRaw) : null;
    if (!String(data.get('name') ?? '').trim()) bad.name = 'missing';
    if (!email) bad.email = 'missing';
    else if (!EMAIL_RE.test(email)) bad.email = 'invalid';
    if (!phoneTyped) bad.phone = 'missing';
    else if (!phone) bad.phone = 'invalid';
    if (!data.get('ageConfirm')) bad.ageConfirm = 'missing';
    if (!data.get('consent')) bad.consent = 'missing';
    if (promoter && !instagram) bad.instagram = instagramRaw ? 'invalid' : 'missing';
    setInvalid(bad);
    if (Object.keys(bad).length) {
      // Unticked boxes are easy to miss (only their text turns red): say it right above the button.
      setError(bad.ageConfirm || bad.consent ? f.errorBoxes : '');
      form.querySelector<HTMLElement>(`[name="${Object.keys(bad)[0]}"]`)?.focus();
      return;
    }
    setState('sending');
    setError('');
    try {
      const res = await fetch('/api/waitlist/join', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          wantsPromoter: promoter,
          name: data.get('name'),
          email,
          phone, // already "+<country code> <number>"
          instagram: instagram || undefined,
          favoriteChapter: chapter.current || undefined,
          consent: true,
          ageConfirm: true,
          marketing: !!data.get('marketing'),
          locale,
          website: data.get('website') || undefined,
          ...readAttribution(),
        }),
      });
      if (res.ok) {
        setSentTo(email);
        setState('done');
        track('waitlist_submit', { chapter: chapter.current, promoter: String(promoter) });
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      setError(body.error === 'rate' ? f.errorRate : f.errorGeneric);
    } catch {
      setError(f.errorGeneric);
    }
    setState('idle');
  }

  if (state === 'done') {
    const mailbox = sentTo ? mailboxFor(sentTo) : null;
    const envelope = (cls: string) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={cls} aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <path d="m3.5 7 8.5 6 8.5-6" />
      </svg>
    );
    return (
      <div ref={doneRef} tabIndex={-1} role="status" className="rounded-md border border-outline-subtle bg-surface-card p-7 text-center outline-none sm:p-10">
        <div className="relative mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full border border-gold/40 bg-gold/10 text-gold" aria-hidden="true">
          {envelope('h-7 w-7')}
          <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full bg-crimson ring-4 ring-surface-card" />
        </div>
        <p className="label text-[0.7rem] text-gold">{t.done.step}</p>
        <h3 className="display mt-3 text-4xl text-cream sm:text-5xl">{t.done.title}</h3>
        <p className="mx-auto mt-4 max-w-md text-muted">{t.done.text}</p>

        {sentTo && (
          <div className="mx-auto mt-7 max-w-sm rounded border border-outline-subtle bg-surface-low px-4 py-3 text-sm">
            <p className="text-xs text-muted">{t.done.sentTo.split('{email}')[0].trim()}</p>
            <p className="mt-0.5 break-all font-semibold text-cream">{sentTo}</p>
          </div>
        )}

        {/* One tap to the inbox (Gmail, Outlook, …): on a phone it opens the app when installed. */}
        {mailbox ? (
          <div className="mx-auto mt-5 max-w-sm">
            <a
              href={mailbox.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track('waitlist_open_mail', { app: mailbox.name })}
              className="group flex min-h-[3.25rem] w-full items-center justify-center gap-3 rounded bg-cream px-6 text-[0.95rem] font-semibold text-on-cream transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              {envelope('h-5 w-5')}
              {t.done.openMail.replace('{app}', mailbox.name)}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 opacity-60 transition group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true">
                <path d="M7 17 17 7M9 7h8v8" />
              </svg>
            </a>
            <p className="mt-2 text-xs text-muted">{t.done.openMailNote}</p>
          </div>
        ) : (
          <p className="mt-5 text-sm text-muted">{t.done.otherApp}</p>
        )}

        <div className="mx-auto mt-7 max-w-sm space-y-1.5 border-t border-outline-subtle pt-5 text-xs text-muted">
          <p>{t.done.hint}</p>
          <p>
            {t.done.wrongEmail}{' '}
            <button
              type="button"
              // A fresh page, with an empty form.
              onClick={() => location.reload()}
              className="font-semibold text-cream underline decoration-gold underline-offset-4 hover:text-gold"
            >
              {t.done.fixEmail}
            </button>
          </p>
        </div>
      </div>
    );
  }

  /** A required box was ticked: it stops being red, and the message above the button goes once no box is missing. */
  const boxTicked = (k: 'ageConfirm' | 'consent') => {
    const rest = { ...invalid };
    delete rest[k];
    setInvalid(rest);
    if (error === f.errorBoxes && !rest.ageConfirm && !rest.consent) setError('');
  };
  const canSubmit =
    !!name.trim() &&
    EMAIL_RE.test(emailVal.trim()) &&
    !!phoneVal.trim() &&
    !!buildPhone(country, phoneVal.trim()) &&
    ageOk &&
    consentOk &&
    (!promoter || !!igHandle);
  /** Red asterisk on required fields. */
  const req = (
    <span aria-hidden="true" className="text-on-crimson-soft">
      {' '}*
    </span>
  );
  const err = (k: string) => (invalid[k] ? 'border-error' : '');
  const box = 'mt-0.5 h-5 w-5 shrink-0 rounded accent-crimson';
  return (
    <form method="post" noValidate onSubmit={onSubmit} className="relative flex flex-col gap-3.5 rounded-md border border-outline-subtle bg-surface-card p-5 sm:gap-4 sm:p-8" aria-describedby="wl-error">
      <div className="mb-0.5">
        <p className="display text-2xl leading-[1.15] text-cream sm:text-3xl">{f.heading}</p>
        {f.headingSub ? <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted">{f.headingSub}</p> : null}
      </div>
      <label className="block">
        <span className="mb-1.5 block text-[0.8125rem] text-on-surface">{f.name}{req}</span>
        <input name="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={80} className={`field ${err('name')}`} aria-invalid={!!invalid.name} />
        {invalid.name && <span className="mt-1 block text-xs text-error">{f.required}</span>}
      </label>
      <label className="block">
        <span className="mb-1.5 block text-[0.8125rem] text-on-surface">{f.email}{req}</span>
        <input name="email" value={emailVal} onChange={(e) => setEmailVal(e.target.value)} type="email" inputMode="email" autoComplete="email" required maxLength={254} className={`field ${err('email')}`} aria-invalid={!!invalid.email} />
        {invalid.email && <span className="mt-1 block text-xs text-error">{invalid.email === 'missing' ? f.required : f.invalidEmail}</span>}
      </label>
      <div>
        <label htmlFor="wl-phone" className="mb-1.5 block text-[0.8125rem] text-on-surface">{f.phone}{req}</label>
        <div className="flex items-stretch gap-2">
          {/* Country code: a native <select> (best on phones), shown compactly as "+351 ▾" */}
          <div className={`field relative flex w-[5.75rem] shrink-0 items-center justify-between !py-0 !pr-2.5 ${err('phone')}`}>
            <span aria-hidden="true" className="text-cream">+{DIAL[country]}</span>
            <span aria-hidden="true" className="text-xs text-muted">▾</span>
            <select
              name="phoneCountry"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              autoComplete="tel-country-code"
              aria-label={f.phoneCountry}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            >
              {countries.length ? (
                countries.map((c) => <option key={c.code} value={c.code}>{`${c.name} (+${c.dial})`}</option>)
              ) : (
                <option value={DEFAULT_COUNTRY}>{`${DEFAULT_COUNTRY} (+${DIAL[DEFAULT_COUNTRY]})`}</option>
              )}
            </select>
          </div>
          <input
            id="wl-phone"
            name="phone"
            value={phoneVal}
            onChange={(e) => setPhoneVal(e.target.value)}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            required
            maxLength={30}
            placeholder={country === 'PT' ? '912 345 678' : ''}
            className={`field min-w-0 flex-1 ${err('phone')}`}
            aria-invalid={!!invalid.phone}
            aria-describedby="phone-hint"
          />
        </div>
        <span id="phone-hint" className={`mt-1 block text-xs ${invalid.phone ? 'text-error' : 'text-muted'}`}>
          {invalid.phone === 'missing' ? f.required : invalid.phone === 'invalid' ? f.invalidPhone : f.phoneHint}
        </span>
      </div>

      {/* Honeypot (bots fill it, humans never see it) */}
      <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="space-y-3.5 pt-1 text-[0.8125rem] leading-snug">
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" name="ageConfirm" required className={box} aria-invalid={!!invalid.ageConfirm} checked={ageOk} onChange={(e) => { setAgeOk(e.target.checked); if (e.target.checked) boxTicked('ageConfirm'); }} />
          <span className={invalid.ageConfirm ? 'text-error' : 'text-on-surface'}>{f.ageConfirm}{req}</span>
        </label>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" name="consent" required className={box} aria-invalid={!!invalid.consent} checked={consentOk} onChange={(e) => { setConsentOk(e.target.checked); if (e.target.checked) boxTicked('consent'); }} />
          <span className={invalid.consent ? 'text-error' : 'text-on-surface'}>
            <a href={privacyHref} target="_blank" className="underline text-cream underline-offset-4 hover:text-gold">
              {f.consent}
            </a>
            {req}
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" name="marketing" defaultChecked className={box} />
          <span className="text-on-surface">{f.marketing}</span>
        </label>

        {/* Promoter: last option; ticking it reveals the Instagram field below and the conditions under the button */}
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" name="wantsPromoter" checked={promoter} onChange={(e) => setPromoter(e.target.checked)} className={box} aria-controls="promoter-instagram promoter-conditions" />
          <span className="min-w-0">
            <span className={promoter ? 'block font-semibold text-cream' : 'block text-on-surface'}>{f.promoter}</span>
            <span className="mt-1 block text-xs leading-relaxed text-muted">{f.promoterHint}</span>
          </span>
        </label>

        {/* Expand the same element + Hick: promoter fields only when opted in */}
        <div className={`expand-mask${promoter ? ' is-open' : ''}`}>
          <div>
            {promoter ? (
              <label id="promoter-instagram" className="block rounded-md border border-crimson bg-crimson-soft p-4">
                <span className="mb-1.5 block text-sm text-cream">{f.instagram}{req}</span>
                {/* The "@" is fixed text inside the box: the person types only the username (a pasted link still works) */}
                <span className="relative block">
                  <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-muted">@</span>
                  <input
                    name="instagram"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    maxLength={120}
                    value={igRaw}
                    onChange={(e) => {
                      // A typed or pasted "@" would show twice next to the fixed one.
                      setIgRaw(e.target.value.replace(/^\s*@+/, ''));
                      if (invalid.instagram) setInvalid(({ instagram: _, ...rest }) => rest);
                    }}
                    // A pasted profile link becomes just the username once the person leaves the box.
                    onBlur={() => igHandle && igHandle !== igRaw.trim() && setIgRaw(igHandle)}
                    className={`field !pl-8 ${invalid.instagram || igBadLive ? 'border-error' : ''}`}
                    aria-invalid={!!invalid.instagram || igBadLive}
                    aria-describedby="instagram-hint"
                  />
                </span>
                <span id="instagram-hint" className={`mt-1 block text-xs ${invalid.instagram || igBadLive ? 'text-error' : 'text-muted'}`}>
                  {invalid.instagram === 'missing' ? f.required : invalid.instagram || igBadLive ? f.invalidInstagram : f.instagramHint}
                </span>
                {/* Instagram can't be checked from our server (it shows a login wall), so the person checks it themselves */}
                {igHandle && !invalid.instagram && (
                  <span className="mt-1 block text-xs text-muted">
                    {f.instagramCheck.split('{link}')[0]}
                    <a href={instagramUrl(igHandle)} target="_blank" rel="noopener noreferrer" className="break-all text-cream underline decoration-gold underline-offset-4 hover:text-gold">
                      instagram.com/{igHandle} ↗
                    </a>
                    {f.instagramCheck.split('{link}')[1]}
                  </span>
                )}
              </label>
            ) : null}
          </div>
        </div>
      </div>


      {/* The list's own perk, right before the button */}
      <p className="flex items-center gap-3 rounded border border-outline-subtle bg-surface-low px-4 py-3 text-[0.8125rem] text-on-surface sm:text-sm">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold/15 text-gold" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-[1.1rem] w-[1.1rem]">
            <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z" />
            <circle cx="7.5" cy="7.5" r="1.5" />
          </svg>
        </span>
        <span>
          {t.discountForm.split('{pct}%')[0]}
          <strong className="text-on-crimson-soft">{site.earlyAccessDiscountPct}%</strong>
          {t.discountForm.split('{pct}%')[1]}
        </span>
      </p>

      <p id="wl-error" role="alert" className="min-h-[1.25rem] text-sm text-error">
        {error}
      </p>

      <button type="submit" disabled={!ready || !canSubmit || state === 'sending'} className="btn btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60">
        {state === 'sending' ? f.submitting : f.submit}
      </button>

      <ul className="grid grid-cols-1 gap-1.5 text-xs text-muted sm:grid-cols-3 sm:gap-2 sm:text-center">
        {f.trust.map((x) => (
          <li key={x} className="flex items-center justify-center gap-1.5">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true">
              <path d="m5 12 5 5L20 7" />
            </svg>
            <span>{x}</span>
          </li>
        ))}
      </ul>

      {promoter && (
        <div id="promoter-conditions" className="space-y-4 border-t border-outline-subtle pt-4 text-sm">
          <div>
            <p className="label text-[0.7rem] text-gold">{r.title}</p>
            <p className="mt-1 text-xs text-muted">{f.promoterAccept}</p>
          </div>
          <div>
            <p className="font-semibold text-cream">{r.earnTitle}</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-muted">
              {r.earn.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-semibold text-cream">{r.bannedTitle}</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-muted">
              {r.banned.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-muted">{r.note}</p>
        </div>
      )}
    </form>
  );
}
