/**
 * Tabs on one page (promoter page, guest page): one panel shown, the others hidden.
 * Markup: buttons with role="tab" and data-tab="<key>" inside a role="tablist", panels with data-tab-panel="<key>".
 * The URL hash keeps the choice on reload and on the back button; the default tab has no hash.
 * Keyboard: ← → move between tabs, Home / End jump to the first / last (the tablist pattern of WAI-ARIA).
 */
export interface TabsOptions {
  /** Tab shown when the hash points at nothing else. */
  defaultKey: string;
  /** Hash (without #, decoded) → tab to show, plus an element to scroll to. Default: the hash is the tab key. */
  resolveHash?: (hash: string) => { tab: string; target?: Element | null };
  /** CustomEvent fired on document after a tab is shown (detail = key). */
  event?: string;
}

export function initTabs({ defaultKey, resolveHash, event }: TabsOptions) {
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"][data-tab]')];
  const panels = [...document.querySelectorAll<HTMLElement>('[data-tab-panel]')];
  if (!tabs.length || !panels.length) return null;

  const keys = tabs.map((t) => t.dataset.tab!);
  const resolve: NonNullable<TabsOptions['resolveHash']> = resolveHash ?? ((id) => ({ tab: keys.includes(id) ? id : defaultKey }));
  const urlFor = (key: string) => (key === defaultKey ? location.pathname + location.search : `#${key}`);

  // Keep the selected tab in view when the tablist scrolls sideways (mobile).
  const reveal = (tab: HTMLElement) => {
    const list = tab.parentElement;
    if (!list || list.scrollWidth <= list.clientWidth) return;
    const pad = 16;
    if (tab.offsetLeft - pad < list.scrollLeft) list.scrollLeft = tab.offsetLeft - pad;
    else if (tab.offsetLeft + tab.offsetWidth + pad > list.scrollLeft + list.clientWidth) list.scrollLeft = tab.offsetLeft + tab.offsetWidth + pad - list.clientWidth;
  };

  const show = (key: string, opts?: { stage?: boolean }) => {
    tabs.forEach((t) => {
      const on = t.dataset.tab === key;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on) reveal(t);
    });
    panels.forEach((p) => {
      const on = p.dataset.tabPanel === key;
      p.hidden = !on;
      // Stage the focus: brief masked entrance on the revealed panel (focus stays on the tab).
      if (on && opts?.stage) {
        p.classList.remove('is-staged');
        void p.offsetWidth;
        p.classList.add('is-staged');
      }
    });
    if (event) document.dispatchEvent(new CustomEvent(event, { detail: key }));
  };

  const select = (key: string) => {
    history.pushState(null, '', urlFor(key));
    show(key, { stage: true });
  };

  const sync = () => {
    const { tab, target } = resolve(decodeURIComponent(location.hash.slice(1)));
    show(tab);
    target?.scrollIntoView({ block: 'start' });
  };

  tabs.forEach((t) => t.addEventListener('click', () => select(t.dataset.tab!)));
  tabs[0]!.closest('[role="tablist"]')?.addEventListener('keydown', (e) => {
    const ev = e as KeyboardEvent;
    const i = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[ev.key];
    if (next === undefined) return;
    ev.preventDefault();
    const tab = tabs[(next + tabs.length) % tabs.length]!;
    tab.focus();
    select(tab.dataset.tab!);
  });
  window.addEventListener('popstate', sync);
  sync();
  return { show, sync };
}
