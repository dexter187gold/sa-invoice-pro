/** POPIA-oriented helpers: consent, access, retention, erase guidance (local workspace). */
export function exportClientPack(client, { invoices = [], tickets = [], payments = [], quotes = [] } = {}) {
  const id = String(client?.id)
  return {
    exportedAt: new Date().toISOString(),
    purpose: 'data_subject_access_request',
    client,
    invoices: invoices.filter((i) => String(i.clientId) === id),
    tickets: tickets.filter((t) => String(t.clientId) === id),
    payments: payments.filter((p) => String(p.clientId) === id),
    quotes: quotes.filter((q) => String(q.clientId) === id),
  }
}

export function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

const CONSENT_KEY = 'saip_popia_consents'
const RETENTION_KEY = 'saip_popia_retention'
const OPERATOR_KEY = 'saip_popia_operator'

export function loadConsents() {
  try {
    return JSON.parse(localStorage.getItem(CONSENT_KEY) || '[]')
  } catch {
    return []
  }
}

export function recordConsent({ clientId, type = 'processing', note = '' }) {
  const row = {
    id: `consent-${Date.now()}`,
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
