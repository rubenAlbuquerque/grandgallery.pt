/**
 * Shared micro-interaction helpers: pulse-to-confirm + copy feedback.
 * Keep under the Doherty threshold (~400ms) so confirmation feels instant.
 */

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Pulse the same element to confirm an action succeeded. */
export const pulseConfirm = (el: HTMLElement) => {
  if (reducedMotion()) return
  el.classList.remove('ui-confirm')
  // Restart the animation if it is already mid-pulse.
  void el.offsetWidth
  el.classList.add('ui-confirm')
  const done = () => el.classList.remove('ui-confirm')
  el.addEventListener('animationend', done, { once: true })
}

/**
 * Copy text, swap the control label on the same element, pulse to confirm, then restore.
 * Uses data-copied for the temporary label when present.
 */
export const copyWithConfirm = async (btn: HTMLButtonElement, text: string) => {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const ta = Object.assign(document.createElement('textarea'), { value: text })
    document.body.append(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
  }

  const label = btn.querySelector<HTMLElement>('[data-copy-label]')
  const target = label ?? btn
  const original = target.textContent
  const copied = btn.dataset.copied
  if (copied) target.textContent = copied
  pulseConfirm(btn)
  if (copied && original != null) {
    window.setTimeout(() => {
      target.textContent = original
    }, 1600)
  }
}
