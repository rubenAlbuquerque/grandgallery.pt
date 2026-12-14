import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

declare global {
  interface Window {
    plausible?: ((event: string, opts?: { props?: Record<string, string> }) => void) & { q?: unknown[] };
    /** Defined only after the visitor accepts analytics cookies (ConsentBanner.astro). */
    gtag?: (...args: unknown[]) => void;
    __lenis?: Lenis;
    __ggReady?: boolean;
  }
}

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T & Element>(sel) as T | null;
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => Array.from(root.querySelectorAll(sel)) as T[];

export function track(event: string, props?: Record<string, string>) {
  try {
    window.plausible?.(event, props ? { props } : undefined);
    window.gtag?.('event', event, props ?? {});
  } catch {
    /* analytics must never break the page */
  }
}

function storage(key: string, value?: string): string | null {
  try {
    if (value !== undefined) localStorage.setItem(key, value);
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

let lenis: Lenis | undefined;

function initSmoothScroll() {
  gsap.registerPlugin(ScrollTrigger);
  if (reduced()) return;
  lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  window.__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis?.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

function jumpTo(target: HTMLElement) {
  const y = target.getBoundingClientRect().top + window.scrollY;
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
}

// ---------- nav background ----------
function initNav() {
  const nav = $('[data-nav]');
  if (!nav) return;
  const onScroll = () => {
    const solid = window.scrollY > 40;
    nav.classList.toggle('bg-ink/80', solid);
    nav.classList.toggle('backdrop-blur-xl', solid);
    nav.classList.toggle('border-line', solid);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Swap "Log in" for the waitlist CTA once the hero is out of view (home only).
  // Not on phones (< 640 px): the CTA doesn't fit in the bar, and the sticky bottom CTA already does that job,
  // so the login icon (next to language) stays.
  const login = $('[data-nav-login]', nav);
  const cta = $('[data-nav-cta]', nav);
  const hero = $('[data-hero]');
  if (!login || !cta || !hero || !('IntersectionObserver' in window)) return;
  const wide = window.matchMedia('(min-width: 640px)');
  let pastHero = false;
  let past: boolean | null = null;
  const apply = () => {
    const next = pastHero && wide.matches;
    if (next === past) return;
    const first = past === null;
    past = next;
    const show = past ? cta : login;
    login.classList.toggle('hidden', past);
    cta.classList.toggle('hidden', !past);
    if (!first && !reduced()) {
      show.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
  };
  new IntersectionObserver(([e]) => {
    pastHero = !e.isIntersecting;
    apply();
  }).observe(hero);
  wide.addEventListener('change', apply);
}

// ---------- reveal on scroll ----------
function initReveals() {
  const els = $$('[data-reveal]');
  if (reduced() || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        el.style.transitionDelay = `${Number(el.dataset.reveal || 0) * 90}ms`;
        el.classList.add('is-in');
        io.unobserve(el);
      }
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.12 },
  );
  els.forEach((el) => io.observe(el));
}

// ---------- scene transitions + scrollspy ----------
function initScenes() {
  const onePage = document.body.hasAttribute('data-one-page');
  const curtain = $('[data-curtain]');
  const label = $('[data-curtain-label]');
  const panels = $$('[data-curtain-panel]');
  let busy = false;

  async function go(id: string, text: string) {
    const target = document.getElementById(id);
    if (!target || busy) return;
    busy = true;
    closeMenu();
    if (reduced() || !curtain || !label) {
      jumpTo(target);
      busy = false;
    } else {
      label.textContent = text;
      gsap.set(curtain, { visibility: 'visible' });
      const tl = gsap.timeline({ defaults: { ease: 'expo.inOut' } });
      tl.fromTo(panels, { yPercent: 100 }, { yPercent: 0, duration: 0.55, stagger: 0.04 })
        .fromTo(label, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.35, ease: 'expo.out' }, '-=0.2')
        .add(() => jumpTo(target))
        .to(label, { yPercent: -40, opacity: 0, duration: 0.25, ease: 'expo.in' }, '+=0.12')
        .to(panels, { yPercent: -100, duration: 0.6, stagger: 0.04 }, '-=0.05')
        .add(() => {
          gsap.set(curtain, { visibility: 'hidden' });
          busy = false;
        });
      await tl;
    }
    history.pushState(null, '', id === 'home' ? location.pathname : `#${id}`);
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }

  if (onePage) {
    document.addEventListener('click', (ev) => {
      const a = (ev.target as Element).closest<HTMLAnchorElement>('a[data-scene-link]');
      if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
      ev.preventDefault();
      go(a.dataset.sceneLink!, a.dataset.sceneLabel ?? '');
    });
    window.addEventListener('popstate', () => {
      const t = document.getElementById(location.hash.slice(1) || 'home');
      if (t) jumpTo(t);
    });
    // Arriving with a hash (e.g. after a language switch): land there instantly.
    if (location.hash) {
      const t = document.getElementById(location.hash.slice(1));
      if (t) requestAnimationFrame(() => jumpTo(t));
    }
  }

  // Scrollspy
  const links = $$<HTMLAnchorElement>('.nav-link');
  const sections = $$('[data-scene]');
  if (!sections.length) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const id = (e.target as HTMLElement).id;
        links.forEach((l) => {
          const on = l.dataset.sceneLink === id;
          l.classList.toggle('text-cream', on);
          if (on) l.setAttribute('aria-current', 'true');
          else l.removeAttribute('aria-current');
        });
        if (onePage && !busy) history.replaceState(null, '', id === 'home' ? location.pathname : `#${id}`);
      }
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  sections.forEach((s) => io.observe(s));
}

// ---------- mobile menu ----------
let closeMenu = () => {};
function initMenu() {
  const menu = $('[data-menu]');
  const openBtn = $<HTMLButtonElement>('[data-menu-open]');
  if (!menu || !openBtn) return;
  const items = $$('[data-menu-item] > a', menu);
  const open = () => {
    menu.classList.remove('hidden');
    menu.classList.add('flex');
    openBtn.setAttribute('aria-expanded', 'true');
    lenis?.stop();
    document.documentElement.style.overflow = 'hidden';
    if (!reduced()) gsap.fromTo(items, { yPercent: 110 }, { yPercent: 0, duration: 0.7, stagger: 0.05, ease: 'expo.out' });
    $<HTMLButtonElement>('[data-menu-close]', menu)?.focus();
  };
  closeMenu = () => {
    if (menu.classList.contains('hidden')) return;
    menu.classList.add('hidden');
    menu.classList.remove('flex');
    openBtn.setAttribute('aria-expanded', 'false');
    document.documentElement.style.overflow = '';
    lenis?.start();
    openBtn.focus({ preventScroll: true });
  };
  openBtn.addEventListener('click', open);
  $('[data-menu-close]', menu)?.addEventListener('click', closeMenu);
  $$('[data-menu-link]', menu).forEach((a) => a.addEventListener('click', () => !document.body.hasAttribute('data-one-page') && closeMenu()));
  document.addEventListener('keydown', (e) => e.key === 'Escape' && closeMenu());
}

// ---------- sticky mobile CTA ----------
function initStickyCta() {
  const bar = $('[data-sticky-cta]');
  if (!bar) return;
  let pastHero = false;
  let formVisible = false;
  const update = () => bar.classList.toggle('translate-y-full', !pastHero || formVisible);
  const hero = $('[data-hero]');
  const form = $('[data-waitlist-form]');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.target === hero) pastHero = !e.isIntersecting;
      if (e.target === form) formVisible = e.isIntersecting;
    }
    update();
  });
  if (hero) io.observe(hero);
  else pastHero = true;
  if (form) io.observe(form);
  update();
}

// ---------- language ----------
function initLang() {
  const locale = document.body.dataset.locale;
  document.addEventListener('click', (ev) => {
    const a = (ev.target as Element).closest<HTMLAnchorElement>('a[data-lang-switch]');
    if (!a) return;
    ev.preventDefault();
    const to = a.dataset.langSwitch!;
    storage('gg_lang', to);
    track('lang_switch', { to });
    const url = new URL(a.href, location.href);
    url.search = location.search;
    url.hash = location.hash;
    document.body.style.transition = 'opacity 180ms ease';
    document.body.style.opacity = '0';
    setTimeout(() => location.assign(url.toString()), reduced() ? 0 : 170);
  });
  const toast = $('[data-lang-toast]');
  if (toast && locale === 'en' && !storage('gg_lang') && navigator.language.toLowerCase().startsWith('pt')) {
    setTimeout(() => {
      toast.classList.remove('hidden');
      toast.classList.add('flex');
    }, 2500);
    $('[data-lang-dismiss]', toast)?.addEventListener('click', () => {
      storage('gg_lang', 'en');
      toast.remove();
    });
  }
}

// ---------- analytics hooks ----------
function initTracking() {
  document.addEventListener('click', (ev) => {
    const el = (ev.target as Element).closest<HTMLElement>('[data-track]');
    if (!el) return;
    let props: Record<string, string> | undefined;
    try {
      props = el.dataset.trackProps ? JSON.parse(el.dataset.trackProps) : undefined;
    } catch {
      /* ignore */
    }
    track(el.dataset.track!, props);
  });
}

/**
 * Counts the visit for the admin charts (src/pages/api/visit.ts). Only public pages carry
 * <meta name="gg-visit">; private pages (guest, promoter, admin) are never counted. No cookies, no storage.
 */
function initVisit() {
  const page = document.querySelector<HTMLMetaElement>('meta[name="gg-visit"]')?.content;
  if (!page || navigator.webdriver) return;
  const q = new URLSearchParams(location.search);
  let source = q.get('utm_source') ?? (q.get('ref') ? 'promotor' : '');
  if (!source && document.referrer) {
    try {
      const host = new URL(document.referrer).hostname;
      if (host !== location.hostname) source = host;
    } catch {
      /* ignore */
    }
  }
  const body = JSON.stringify({ page, source });
  if (!navigator.sendBeacon?.('/api/visit', body)) fetch('/api/visit', { method: 'POST', body, keepalive: true }).catch(() => null);
}

// ---------- countdown & counter ----------
function initCountdowns() {
  for (const el of $$('[data-countdown]')) {
    const target = new Date(el.dataset.countdown!).getTime();
    const parts = { d: $('[data-d]', el), h: $('[data-h]', el), m: $('[data-m]', el), s: $('[data-s]', el) };
    const tick = () => {
      const diff = Math.max(0, target - Date.now());
      const d = Math.floor(diff / 864e5);
      const h = Math.floor((diff % 864e5) / 36e5);
      const m = Math.floor((diff % 36e5) / 6e4);
      const s = Math.floor((diff % 6e4) / 1e3);
      if (parts.d) parts.d.textContent = String(d);
      if (parts.h) parts.h.textContent = String(h).padStart(2, '0');
      if (parts.m) parts.m.textContent = String(m).padStart(2, '0');
      if (parts.s) parts.s.textContent = String(s).padStart(2, '0');
    };
    tick();
    setInterval(tick, 1000);
  }
}

/** /waitlist early access card: shows "opens in" before, "closes in" during, hides it after. */
function initEarlyAccess() {
  for (const el of $$('[data-early-access]')) {
    const opens = new Date(el.dataset.opens!).getTime();
    const closes = new Date(el.dataset.closes!).getTime();
    const before = $('[data-ea-state="before"]', el);
    const open = $('[data-ea-state="open"]', el);
    const tick = () => {
      const now = Date.now();
      el.hidden = now >= closes;
      if (before) before.hidden = now >= opens;
      if (open) open.hidden = now < opens || now >= closes;
      return now < closes;
    };
    if (tick()) {
      const id = setInterval(() => tick() || clearInterval(id), 1000);
    }
  }
}

async function initCounter() {
  const els = $$('[data-counter]');
  if (!els.length) return;
  try {
    const res = await fetch('/api/waitlist/count');
    const data = (await res.json()) as { show: boolean; n: number | null };
    if (!data.show || !data.n) return;
    const nf = new Intl.NumberFormat(document.documentElement.lang);
    els.forEach((el) => {
      el.textContent = (el.dataset.counter ?? '{n}').replace('{n}', nf.format(data.n!) + '+');
      el.classList.remove('hidden');
    });
  } catch {
    /* counter is optional */
  }
}

// ---------- hero & parallax ----------
function initHero() {
  const hero = $('[data-hero]');
  if (!hero || reduced()) return;
  const cols = $$('[data-hero-col]', hero);
  const letters: HTMLElement[] = [];
  $$('[data-split]', hero).forEach((line) => {
    const text = line.textContent ?? '';
    line.setAttribute('aria-hidden', 'true');
    line.textContent = '';
    for (const ch of text) {
      const span = document.createElement('span');
      span.textContent = ch;
      span.style.display = 'inline-block';
      line.appendChild(span);
      letters.push(span);
    }
  });
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.fromTo(cols, { clipPath: 'inset(100% 0 0 0)', scale: 1.15 }, { clipPath: 'inset(0% 0 0 0)', scale: 1, duration: 1.6, stagger: 0.12 })
    .fromTo(letters, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, stagger: 0.035 }, 0.5)
    .fromTo($$('[data-hero-fade]', hero), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.1 }, 1.1);
}

function initParallax() {
  if (reduced()) return;
  $$('[data-parallax]').forEach((el) => {
    const speed = Number(el.dataset.parallax || 0.2);
    gsap.to(el, {
      yPercent: speed * 100,
      ease: 'none',
      scrollTrigger: { trigger: el.closest('section') ?? el, start: 'top top', end: 'bottom top', scrub: true },
    });
  });
}

export function initSite() {
  window.__ggReady = true;
  initSmoothScroll();
  initNav();
  initMenu();
  initScenes();
  initReveals();
  initStickyCta();
  initLang();
  initTracking();
  initVisit();
  initCountdowns();
  initEarlyAccess();
  initCounter();
  initHero();
  initParallax();
}
