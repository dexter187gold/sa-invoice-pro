/**
 * Apply Paystack return / verify payloads to the local desk invoice.
 * On success, deep-link target is exposed as result.deepLink = /invoices/:id
 */

const LS_PENDING = 'saip_paystack_pending_refs'
const SS_DEEP = 'saip_paystack_deeplink'

function readPending() {
  try {
    return JSON.parse(localStorage.getItem(LS_PENDING) || '[]')
  } catch {
    return []
  }
}

function writePending(arr) {
  try {
    localStorage.setItem(LS_PENDING, JSON.stringify((arr || []).slice(-40)))
  } catch {}
}

export function rememberPaystackReference({ reference, invoiceId, invoiceNumber, amount }) {
  if (!reference) return
  const list = readPending().filter((x) => x.reference !== reference)
  list.push({
    reference,
    invoiceId: invoiceId || null,
    invoiceNumber: invoiceNumber || null,
    amount: amount != null ? Number(amount) : null,
    at: new Date().toISOString(),
  })
  writePending(list)
}

export function consumePaystackDeepLink() {
  try {
    const raw = sessionStorage.getItem(SS_DEEP)
    if (!raw) return null
    sessionStorage.removeItem(SS_DEEP)
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function setDeepLink(invoiceId, number) {
  if (!invoiceId) return
  try {
    sessionStorage.setItem(
      SS_DEEP,
      JSON.stringify({ invoiceId, number: number || null, at: new Date().toISOString() }),
    )
  } catch {}
}

export async function applyPaystackReturnFromUrl(search = typeof location !== 'undefined' ? location.search : '') {
  const params = new URLSearchParams(search || '')
  const reference = params.get('reference') || params.get('trxref') || ''
  if (!reference) return { ok: false, reason: 'no_reference' }

  // A browser return URL is user-controlled input, not proof of payment.
  // Only a server-verified Paystack webhook may change invoice payment state.
  return { ok: false, reason: 'server_verification_required', reference }
}

export async function flushPendingPaystackRefs() {
  // Pending browser references must never be replayed as paid without server verification.
  return {
    applied: 0,
    references: [],
    deepLink: null,
    reason: 'server_verification_required',
  }
}

/**
 * App boot compatibility entry point. The URL handler is a no-op when there is
 * no Paystack reference, so normal launches never mutate invoice state.
 */
export async function applyPendingPaystackReturn() {
  return applyPaystackReturnFromUrl()
}
