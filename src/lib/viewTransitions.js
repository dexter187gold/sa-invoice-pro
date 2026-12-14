/**
 * View Transitions API — progressive enhancement for SPA route changes.
 * Safe no-op where unsupported (older WebViews).
 * @see https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API
 */

export function supportsViewTransitions() {
  return typeof document !== 'undefined' && typeof document.startViewTransition === 'function'
}

/**
 * Run an update callback inside startViewTransition when available.
 * @param {() => void | Promise<void>} updateCallback
 * @returns {Promise<void>}
 */
export async function withViewTransition(updateCallback) {
  if (!supportsViewTransitions()) {
    await updateCallback()
    return
  }
  try {
    const vt = document.startViewTransition(async () => {
      await updateCallback()
    })
    await vt.finished.catch(() => {})
  } catch {
    await updateCallback()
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

/** Mark document for CSS view-transition hooks (optional class on <html>). */
export function armViewTransitionClass(on = true) {
  try {
    document.documentElement.classList.toggle('sa-vt-active', !!on)
  } catch {}
}
