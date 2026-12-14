/**
 * Instagram Stories-style swipe between the promoter panel and the client app.
 * Prefetches the other page and slides it in beside the current one while dragging —
 * the next page is already visible, no blank gap. Tap the area-switch link does the same.
 *
 * Real phones (Samsung etc.): `touch-action: pan-y` + pointer capture so Chrome/One UI
 * does not cancel the gesture for scroll or the edge-back swipe.
 */
const FLAG = 'gg-area-switch'
const LOCK_PX = 10
const COMMIT_RATIO = 0.22
const COMMIT_VELOCITY = 0.45
const EDGE_PX = 28
/** Rubber band past the edge — resistance when dragging the wrong way. */
const RUBBER = 0.22
const SNAP_MS = 280

type Direction = 'left' | 'right'

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const scrollsSideways = (el: Element) => {
  const { overflowX } = getComputedStyle(el)
  return (overflowX === 'auto' || overflowX === 'scroll') && el.scrollWidth > el.clientWidth
}

const blocksSwipe = (target: EventTarget | null) => {
  if (document.querySelector('dialog[open]')) return true
  for (let el = target instanceof Element ? target : null; el; el = el.parentElement) {
    if (el.matches('input, textarea, select, [contenteditable], [role="slider"], [data-no-swipe]') || scrollsSideways(el)) return true
  }
  return false
}

const mainEl = () => document.getElementById('main')

/** Skip enter animation: the user already watched the next page slide in. */
const clearArrivalFlag = () => {
  sessionStorage.removeItem(FLAG)
  delete document.documentElement.dataset.ggArrive
}

const playArrival = () => {
  // Dual-sheet swipe already revealed the destination — land at rest, no second slide.
  clearArrivalFlag()
  const main = mainEl()
  if (!main) return
  main.style.transform = ''
  main.style.transition = ''
}

type NextSheet = { el: HTMLElement; href: string }

const cache = new Map<string, string>()

const fetchHtml = async (href: string) => {
  const hit = cache.get(href)
  if (hit) return hit
  const res = await fetch(href, { credentials: 'same-origin', headers: { Accept: 'text/html' } })
  if (!res.ok) throw new Error(String(res.status))
  const html = await res.text()
  cache.set(href, html)
  return html
}

const buildNextSheet = (html: string, sign: number, href: string): NextSheet => {
  document.getElementById('gg-area-next')?.remove()
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const remoteMain = doc.getElementById('main')
  const el = document.createElement('div')
  el.id = 'gg-area-next'
  el.setAttribute('aria-hidden', 'true')
  el.style.cssText = [
    'position:fixed',
    'inset:0',
    'z-index:30',
    'overflow:auto',
    'overscroll-behavior:none',
    'background:var(--color-ink,#12100c)',
    'pointer-events:none',
    `transform:translate3d(${-sign * 100}vw,0,0)`,
    'will-change:transform',
  ].join(';')
  // Keep the same shell chrome (nav stays); only the page body slides like a story.
  el.innerHTML = remoteMain?.innerHTML ?? ''
  document.body.append(el)
  return { el, href }
}

const setPair = (main: HTMLElement, next: HTMLElement | null, x: number, sign: number) => {
  main.style.position = 'relative'
  main.style.zIndex = '31'
  main.style.willChange = 'transform'
  main.style.transform = `translate3d(${x}px,0,0)`
  if (next) next.style.transform = `translate3d(${-sign * innerWidth + x}px,0,0)`
}

const clearPair = (main: HTMLElement) => {
  main.style.transform = ''
  main.style.transition = ''
  main.style.position = ''
  main.style.zIndex = ''
  main.style.willChange = ''
  document.getElementById('gg-area-next')?.remove()
}

export const initAreaSwipe = (link: HTMLAnchorElement) => {
  const direction = link.dataset.swipe as Direction
  const sign = direction === 'left' ? -1 : 1
  const main = mainEl()
  if (!main) return

  // Let vertical scroll work; keep horizontal moves for this gesture (needed on Android).
  document.documentElement.style.touchAction = 'pan-y'
  main.style.touchAction = 'pan-y'

  type Drag = { id: number; x0: number; y0: number; t0: number; x: number; lock: 'h' | 'v' | null }
  let drag: Drag | null = null
  let going = false
  let next: NextSheet | null = null
  let loading: Promise<void> | null = null

  playArrival()

  const ensureNext = () => {
    if (next?.href === link.href) return loading ?? Promise.resolve()
    if (loading) return loading
    loading = fetchHtml(link.href)
      .then((html) => {
        next = buildNextSheet(html, sign, link.href)
        loading = null
      })
      .catch(() => {
        loading = null
        next = null
      })
    return loading
  }

  void ensureNext()

  const navigate = async (fromX: number) => {
    if (going) return
    going = true
    await ensureNext()
    const sheet = next?.el
    const target = sign * innerWidth

    if (reducedMotion() || !sheet) {
      clearArrivalFlag()
      location.assign(link.href)
      return
    }

    main.style.transition = `transform ${SNAP_MS}ms cubic-bezier(0.32, 0.72, 0, 1)`
    sheet.style.transition = `transform ${SNAP_MS}ms cubic-bezier(0.32, 0.72, 0, 1)`
    setPair(main, sheet, fromX || 0, sign)
    requestAnimationFrame(() => setPair(main, sheet, target, sign))
    await new Promise((r) => window.setTimeout(r, SNAP_MS))
    // Destination already fills the screen — hard navigate with no second enter animation.
    clearArrivalFlag()
    location.assign(link.href)
  }

  const snapBack = () => {
    const sheet = next?.el ?? null
    if (reducedMotion()) {
      clearPair(main)
      return
    }
    main.style.transition = `transform ${SNAP_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
    if (sheet) sheet.style.transition = `transform ${SNAP_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
    setPair(main, sheet, 0, sign)
    window.setTimeout(() => {
      main.style.transition = ''
      if (sheet) {
        sheet.style.transition = ''
        sheet.style.transform = `translate3d(${-sign * innerWidth}px,0,0)`
      }
      main.style.transform = ''
      main.style.willChange = ''
      main.style.position = ''
      main.style.zIndex = ''
    }, SNAP_MS + 40)
  }

  const dragX = (raw: number) => (Math.sign(raw) === sign || raw === 0 ? raw : raw * RUBBER)

  const finish = (clientX: number) => {
    if (!drag) return
    const { x, t0, lock, x0 } = drag
    drag = null
    if (going) return
    if (lock !== 'h') {
      clearPair(main)
      void ensureNext()
      return
    }
    const dt = Math.max(1, Date.now() - t0)
    const velocity = (clientX - x0) / dt
    const committed =
      Math.sign(x) === sign &&
      (Math.abs(x) >= innerWidth * COMMIT_RATIO || (Math.sign(velocity) === sign && Math.abs(velocity) >= COMMIT_VELOCITY))
    if (committed) void navigate(x)
    else snapBack()
  }

  link.addEventListener('click', (e) => {
    e.preventDefault()
    void navigate(0)
  })

  document.addEventListener(
    'pointerdown',
    (e) => {
      if (going || !e.isPrimary || e.button !== 0) {
        drag = null
        return
      }
      // Leave a strip for the OS back gesture; swipe from the rest of the page.
      const nearEdge = e.clientX < EDGE_PX || e.clientX > innerWidth - EDGE_PX
      if (nearEdge || blocksSwipe(e.target)) {
        drag = null
        return
      }
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: Date.now(), x: 0, lock: null }
      main.style.transition = 'none'
      if (next?.el) next.el.style.transition = 'none'
      try {
        main.setPointerCapture(e.pointerId)
      } catch {
        /* capture is optional; touch-action still helps */
      }
      void ensureNext()
    },
    { passive: true },
  )

  document.addEventListener(
    'pointermove',
    (e) => {
      if (!drag || e.pointerId !== drag.id || going) return
      const dx = e.clientX - drag.x0
      const dy = e.clientY - drag.y0
      if (!drag.lock) {
        if (Math.abs(dx) < LOCK_PX && Math.abs(dy) < LOCK_PX) return
        drag.lock = Math.abs(dx) >= Math.abs(dy) ? 'h' : 'v'
        if (drag.lock === 'v') {
          drag = null
          clearPair(main)
          void ensureNext()
          return
        }
      }
      if (drag.lock !== 'h') return
      if (e.cancelable) e.preventDefault()
      drag.x = dragX(dx)
      setPair(main, next?.el ?? null, drag.x, sign)
    },
    { passive: false },
  )

  document.addEventListener(
    'pointerup',
    (e) => {
      if (!drag || e.pointerId !== drag.id) return
      finish(e.clientX)
    },
    { passive: true },
  )

  document.addEventListener(
    'pointercancel',
    (e) => {
      if (!drag || e.pointerId !== drag.id) return
      // Browser stole the gesture (scroll/back). If we already locked horizontal, decide from last x.
      const lastX = drag.x
      const lastClientX = drag.x0 + lastX
      if (drag.lock === 'h') finish(lastClientX)
      else {
        drag = null
        snapBack()
      }
    },
    { passive: true },
  )
}
