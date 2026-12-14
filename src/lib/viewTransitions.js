/**
 * View Transitions API — progressive enhancement for SPA route / UI changes.
 * Includes named-element morph helpers (list → detail).
 * Safe no-op where unsupported.
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API
 * @see docs/VIEW_TRANSITIONS_API.md
 * @see docs/NAMED_MORPHS_WAAPI_MOTION_ONE.md
 */

export function supportsViewTransitions() {
  return typeof document !== 'undefined' && typeof document.startViewTransition === 'function'
}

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
    await vt.finished.catch(() => {})
  } catch {
    await updateCallback()
  } finally {
    armViewTransitionClass(false, className)
  }
}

export function navigateWithTransition(navigate, to, opts) {
  return withViewTransition(() => {
    navigate(to, opts)
  })
}

/**
 * Assign view-transition-name so two elements can morph across a transition.
 * Use the SAME name on the source (list row) and target (detail header).
 * Clear with null when the element unmounts to avoid name collisions.
 *
 * @param {HTMLElement|null} el
 * @param {string|null} name e.g. 'inv-hero' or `job-${id}`
 */
export function setViewTransitionName(el, name) {
  if (!el) return
  try {
    if (name) el.style.viewTransitionName = String(name)
    else el.style.viewTransitionName = ''
  } catch {}
}

/**
 * React-friendly: return style object for view-transition-name.
 * @param {string|null|undefined} name
 * @returns {{ viewTransitionName?: string }}
 */
export function viewTransitionNameStyle(name) {
  if (!name) return {}
  return { viewTransitionName: String(name) }
}

/**
 * Build a stable morph name for an entity.
 * @param {'inv'|'job'|'cli'|'quote'} kind
 * @param {string|number} id
 */
export function morphName(kind, id) {
  return `${kind}-${String(id || 'x').replace(/[^a-zA-Z0-9_-]/g, '')}`
}

export function armViewTransitionClass(on = true, className = 'sa-vt-active') {
  try {
    document.documentElement.classList.toggle(className, !!on)
  } catch {}
}

export function viewTransitionCapability() {
  const supported = supportsViewTransitions()
  return {
    supported,
    types: supported ? ['same-document', 'root-cross-fade', 'named-element'] : [],
    note: supported
      ? 'Root + named morphs available via startViewTransition'
      : 'Falls back to instant updates (no animation)',
  }
}
