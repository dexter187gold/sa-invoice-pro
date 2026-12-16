/**
 * Backend-side business type lock (data rules).
 * Frontend must not silently change type after setup; this module is the guard.
 * @module businessTypeLockBackend
 */

/**
 * @param {object|null|undefined} company
 * @returns {boolean}
 */
export function isCompanyBusinessTypeLocked(company) {
  if (!company || typeof company !== 'object') return false
  if (company.businessTypeLocked === true) return true
  if (company.businessTypeLocked === 1 || company.businessTypeLocked === '1') return true
  return false
}

/**
 * Merge a company update without allowing businessType to change when locked.
 * @param {object} existing - current company row
 * @param {object} patch - incoming fields
 * @param {{ allowUnlock?: boolean }} [opts]
 * @returns {{ ok: boolean, company: object, error?: string }}
 */
export function mergeCompanyPreservingBusinessTypeLock(existing, patch, opts = {}) {
  const base = { ...(existing || {}) }
  const next = { ...base, ...(patch || {}) }

  if (isCompanyBusinessTypeLocked(base) && !opts.allowUnlock) {
    // Keep original type and lock flag
    next.businessType = base.businessType
    next.businessTypeLocked = true
    if (patch && patch.businessType != null && String(patch.businessType) !== String(base.businessType)) {
      return {
        ok: false,
        company: base,
        error: 'Business type is locked after setup and cannot be changed',
      }
    }
  }

  if (patch?.businessTypeLocked === true) {
    next.businessTypeLocked = true
  }

  return { ok: true, company: next }
}

/**
 * Normalize company payload before IndexedDB put.
 * @param {object} company
 */
export function normalizeCompanyLockFields(company) {
  if (!company || typeof company !== 'object') return company
  const out = { ...company }
  if (out.businessTypeLocked === true || out.businessTypeLocked === 1 || out.businessTypeLocked === '1') {
    out.businessTypeLocked = true
  } else if (out.businessTypeLocked === false || out.businessTypeLocked === 0 || out.businessTypeLocked === '0') {
    out.businessTypeLocked = false
  }
  return out
}
