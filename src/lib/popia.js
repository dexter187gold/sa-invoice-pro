/** POPIA-oriented helpers: consent, access, retention, erase guidance (local workspace). */

const CONSENT_KEY = 'saip_popia_consents'
const RETENTION_KEY = 'saip_popia_retention'
const OPERATOR_KEY = 'saip_popia_operator'

export function loadConsents() {
  try {
    const raw = JSON.parse(localStorage.getItem(CONSENT_KEY) || '[]')
    return Array.isArray(raw) ? raw : []
  } catch {
    return []
  }
}

export function logConsent({ clientId, type = 'service', note = '' } = {}) {
  const row = {
    id: 'c_' + Date.now().toString(36),
    clientId: clientId || null,
    type,
    note: String(note || '').slice(0, 200),
    at: new Date().toISOString(),
  }
  const list = loadConsents()
  list.unshift(row)
  localStorage.setItem(CONSENT_KEY, JSON.stringify(list.slice(0, 500)))
  return row
}

export function consentsForClient(clientId) {
  return loadConsents().filter((c) => String(c.clientId) === String(clientId))
}

export function loadRetentionPolicy() {
  try {
    return {
      clientsMonths: 60,
      invoicesMonths: 60,
      ticketsMonths: 36,
      marketingMonths: 24,
      ...JSON.parse(localStorage.getItem(RETENTION_KEY) || '{}'),
    }
  } catch {
    return { clientsMonths: 60, invoicesMonths: 60, ticketsMonths: 36, marketingMonths: 24 }
  }
}

export function saveRetentionPolicy(patch) {
  const next = { ...loadRetentionPolicy(), ...patch }
  localStorage.setItem(RETENTION_KEY, JSON.stringify(next))
  return next
}

export function loadOperatorNotice() {
  try {
    return JSON.parse(localStorage.getItem(OPERATOR_KEY) || '{}')
  } catch {
    return {}
  }
}

export function saveOperatorNotice(patch) {
  const next = { ...loadOperatorNotice(), ...patch, updatedAt: new Date().toISOString() }
  localStorage.setItem(OPERATOR_KEY, JSON.stringify(next))
  return next
}

export const POPIA_OPERATOR_CHECKLIST = [
  { id: 'purpose', label: 'Only collect data needed to quote, invoice, and complete jobs' },
  { id: 'consent', label: 'Log consent when processing personal data beyond core service' },
  { id: 'access', label: 'Honour data-subject access requests with a local export pack' },
  { id: 'secure', label: 'Use device lock + backups; do not email full workspace dumps casually' },
  { id: 'retention', label: 'Set retention windows; soft-delete before permanent purge' },
  { id: 'third_party', label: 'Only share with processors needed (payment, SMS) under contract' },
]

export function anonymizeClientRecord(client) {
  return {
    ...client,
    name: 'Redacted client',
    email: '',
    phone: '',
    company: client.company ? 'Redacted company' : '',
    notes: '',
    address: '',
    popiaRedactedAt: new Date().toISOString(),
    popiaRedacted: true,
  }
}

export function popiaNoticeText(company) {
  const name = company?.name || 'This business'
  return (
    `${name} processes personal information to provide quotes, invoices, job cards, and support. ` +
    'Data is stored primarily on this device (and optional cloud sync if enabled). ' +
    'You may request access, correction, or deletion subject to legal retention (e.g. tax invoices). ' +
    'Contact the business using the details on your invoice or statement.'
  )
}

/** Months → cutoff ISO date */
export function retentionCutoffIso(months) {
  const m = Math.max(1, Number(months) || 12)
  const d = new Date()
  d.setMonth(d.getMonth() - m)
  return d.toISOString()
}

/**
 * Soft-anonymise clients older than retention window.
 * Does NOT hard-delete tax invoices — only redacts client PII when stale.
 */
export async function purgeExpiredClients(dbApi, storeName = 'clients', policy) {
  const pol = policy || loadRetentionPolicy()
  const cutoff = retentionCutoffIso(pol.clientsMonths)
  const rows = (await dbApi.getAll(storeName)) || []
  let redacted = 0
  let skipped = 0
  for (const c of rows) {
    if (c.popiaRedacted) { skipped++; continue }
    const stamp = c.updatedAt || c.createdAt || c.lastInvoiceAt || ''
    if (!stamp || String(stamp) > cutoff) { skipped++; continue }
    if (c.hasOpenBalance) { skipped++; continue }
    await dbApi.put(storeName, anonymizeClientRecord(c))
    redacted++
  }
  return { scanned: rows.length, redacted, skipped, cutoff }
}


/** Backwards-compatible name used by the consent UI. */
export function recordConsent(options = {}) {
  return logConsent(options)
}

/** Download a JSON data pack without leaking an object URL after use. */
export function downloadJson(filename, data) {
  const safeName = String(filename || 'sa-invoice-pro-export.json').replaceAll('/', '-').replaceAll(String.fromCharCode(92), '-').replaceAll(String.fromCharCode(0), '').slice(0, 180)
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = safeName.endsWith('.json') ? safeName : safeName + '.json'
  anchor.style.display = 'none'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
