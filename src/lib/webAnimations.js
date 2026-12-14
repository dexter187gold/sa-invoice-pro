/**
 * Web Animations API (WAAPI) helpers — zero dependencies.
 * Prefer for one-off imperative motion; keep CSS utilities for declarative UI.
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/API/Web_Animations_API
 * @see docs/NAMED_MORPHS_WAAPI_MOTION_ONE.md
 */

export function supportsWebAnimations() {
  return typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function'
}

/**
 * Animate an element with WAAPI; resolves when finished or immediately if unsupported.
 * @param {Element|null} el
 * @param {Keyframe[]|PropertyIndexedKeyframes} keyframes
 * @param {number|KeyframeAnimationOptions} [options]
 * @returns {Promise<Animation|null>}
 */
export async function animateElement(el, keyframes, options = { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' }) {
  if (!el || !supportsWebAnimations()) return null
  try {
    const anim = el.animate(keyframes, options)
    await anim.finished.catch(() => {})
    return anim
  } catch {
    return null
  }
}

/** Soft fade + rise — list cards, toasts */
export function fadeSlideIn(el, ms = 280) {
  return animateElement(
    el,
    [
      { opacity: 0, transform: 'translateY(10px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ],
    { duration: ms, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' },
  )
}

/** Brief press scale — buttons when CSS :active is not enough */
export function pressPulse(el, ms = 140) {
  return animateElement(
    el,
    [
      { transform: 'scale(1)' },
      { transform: 'scale(0.96)' },
      { transform: 'scale(1)' },
    ],
    { duration: ms, easing: 'ease-out' },
  )
}

/** Cancel all WAAPI animations on element */
export function cancelAnimations(el) {
  if (!el || !supportsWebAnimations()) return
  try {
    el.getAnimations?.().forEach((a) => a.cancel())
  } catch {}
}
