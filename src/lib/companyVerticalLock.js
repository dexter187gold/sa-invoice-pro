/** Helpers for locking business type after setup */
import { applyBusinessType } from './businessTypes.js'
import { setBusinessTypeLocked } from '../verticals/applyVertical.js'

/** Call when setup finishes successfully. */
export function lockBusinessTypeAfterSetup(businessTypeId) {
  const id = String(businessTypeId || '').trim() || 'other'
  try {
    applyBusinessType(id, { force: true, lock: true })
  } catch {
    try { setBusinessTypeLocked(true) } catch {}
  }
  return { businessType: id, businessTypeLocked: true }
}

export function withBusinessTypeLock(companyPayload, businessTypeId) {
  const lock = lockBusinessTypeAfterSetup(businessTypeId)
  return {
    ...(companyPayload || {}),
    businessType: lock.businessType,
    businessTypeLocked: true,
  }
}
