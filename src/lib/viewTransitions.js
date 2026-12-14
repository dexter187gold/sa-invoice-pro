/**
 * View Transitions API — progressive enhancement for SPA route / UI changes.
 * Safe no-op where unsupported (older Android WebViews, Firefox without flag).
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API
 * @see https://developer.chrome.com/docs/web-platform/view-transitions
 */

export function supportsViewTransitions() {
  return typeof document !== 'undefined' && typeof document.startViewTransition === 'function'
}

/**
 * Run an update callback inside startViewTransition when available.
 * The browser snapshots the old DOM, runs the callback (new DOM), then
 * cross-fades old → new using ::view-transition-* pseudo-elements.
 *
 * @param {() => void | Promise<void>} updateCallback
 * @param {{ className?: string }} [options] optional class on <html> during transition
 * @returns {Promise<void>}
 */
export async function withViewTransition(updateCallback, options = {}) {
  const { className = 'sa-vt-active' } = options

  if (!supportsViewTransitions()) {
    await updateCallback()
    return
  }

  try {
    armViewTransitionClass(true, className)
    const vt = document.startViewTransition(async () => {
      await updateCallback()
    })
    // finished rejects if skipped; never throw to callers
    await vt.finished.catch(() => {})
  } catch {
    await updateCallback()
  } finally {
    armViewTransitionClass(false, className)
  }
}

/**
 * Navigate with a view transition (react-router navigate).
 * @param {(to: any, opts?: any) => void} navigate
 * @param {string|number} to
 * @param {object} [opts]
 */
export function navigateWithTransition(navigate, to, opts) {
  return withViewTransition(() => {
    navigate(to, opts)
  })
}

/**
 * Assign a view-transition-name so two elements can morph into each other
 * (e.g. list row → detail header). Clear with null when unmounting.
 * @param {HTMLElement|null} el
 * @param {string|null} name
 */
export function setViewTransitionName(el, name) {
  if (!el) return
  try {
    if (name) el.style.viewTransitionName = name
    else el.style.viewTransitionName = ''
  } catch {}
}

/**
 * Toggle a class on <html> for CSS hooks during the transition window.
 * @param {boolean} on
 * @param {string} [className]
 */
export function armViewTransitionClass(on = true, className = 'sa-vt-active') {
  try {
    document.documentElement.classList.toggle(className, !!on)
  } catch {}
}

/**
 * Snapshot of API capability for diagnostics / Settings about panel.
 * @returns {{ supported: boolean, types: string[] }}
 */
export function viewTransitionCapability() {
  const supported = supportsViewTransitions()
  return {
    supported,
    // Same-document SPA transitions are the main path we use
    types: supported ? ['same-document', 'root-cross-fade'] : [],
    note: supported
      ? 'Browser will cross-fade root on navigateWithTransition calls'
      : 'Falls back to instant navigation (no animation)',
  }
}
