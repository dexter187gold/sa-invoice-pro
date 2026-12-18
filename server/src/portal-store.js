/**
 * File-backed portal tokens + quote decisions + client portal accounts for saip-sync / local API.
 * DATA_DIR/portal-store.json
 *
 * Schema (v2):
 *   tokens[inviteToken]  — desk-issued portal snapshot (quotes/invoices/jobs)
 *   decisions[]          — quote decisions audit
 *   accounts[email]      — PIN-authenticated customer accounts bound to an invite token
 *   sessions[sessionTok] — short-lived sessions after register/login (never store plain PIN)
 */
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data')
const STORE_PATH = path.join(DATA_DIR, 'portal-store.json')

function ensureDir() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  } catch {}
}

function load() {
  ensureDir()
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'))
      return {
        tokens: raw.tokens || {},
        decisions: raw.decisions || [],
        accounts: raw.accounts || {},
        sessions: raw.sessions || {},
      }
    }
  } catch (e) {
    console.warn('[portal-store] load', e.message)
  }
  return { tokens: {}, decisions: [], accounts: {}, sessions: {} }
}

function save(data) {
  ensureDir()
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf8')
}

function hashPin(pin, salt) {
  const s = salt || crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(String(pin), s, 32).toString('hex')
  return { salt: s, hash }
}

function verifyPin(pin, salt, expectedHash) {
  if (!salt || !expectedHash) return false
  const { hash } = hashPin(pin, salt)
  try {
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(expectedHash, 'hex'))
  } catch {
    return false
  }
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase()
}

function validatePin(pin) {
  const p = String(pin || '')
  return p.length >= 6 && p.length <= 12
}

export function createPortalToken(payload = {}, { days = 90 } = {}) {
  const data = load()
  const token =
    crypto.randomBytes(18).toString('base64url') ||
    ('pt_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10))
  const expires = new Date(Date.now() + Math.max(1, Number(days) || 90) * 86400000).toISOString()
  const row = {
    token,
    clientId: payload.clientId || payload.client?.id || '',
    company: payload.company || {},
    client: payload.client || {},
    quotes: Array.isArray(payload.quotes) ? payload.quotes : [],
    invoices: Array.isArray(payload.invoices) ? payload.invoices : [],
    tickets: Array.isArray(payload.tickets) ? payload.tickets : [],
    payments: Array.isArray(payload.payments) ? payload.payments : [],
    accountStatement: payload.accountStatement || {},
    createdAt: new Date().toISOString(),
    expires,
    workspaceId: payload.workspaceId || '',
  }
  data.tokens[token] = row
  save(data)
  return row
}

export function getPortalByToken(token) {
  const t = String(token || '').trim()
  if (!t) return null
  const data = load()
  const row = data.tokens[t]
  if (!row) return null
  if (row.expires && new Date(row.expires).getTime() < Date.now()) {
    return { expired: true, row }
  }
  return { expired: false, row }
}

/** Merge decision into stored quote list for this token. */
export function applyQuoteDecision(token, quoteId, action, note = '') {
  const found = getPortalByToken(token)
  if (!found) {
    const err = new Error('Portal link invalid or expired')
    err.status = 404
    err.code = 'PORTAL_NOT_FOUND'
    throw err
  }
  if (found.expired) {
    const err = new Error('Portal link expired')
    err.status = 410
    err.code = 'PORTAL_EXPIRED'
    throw err
  }
  const act = String(action || '').toLowerCase()
  const accepted = act === 'approve' || act === 'accept'
  const rejected = act === 'reject' || act === 'decline'
  if (!accepted && !rejected) {
    const err = new Error('Action must be approve or reject')
    err.status = 400
    throw err
  }
  const status = accepted ? 'accepted' : 'rejected'
  const now = new Date().toISOString()
  const data = load()
  const row = data.tokens[token]
  const quotes = Array.isArray(row.quotes) ? row.quotes : []
  const idx = quotes.findIndex((q) => String(q.id) === String(quoteId))
  if (idx < 0) {
    const err = new Error('Quote not found on this portal')
    err.status = 404
    err.code = 'QUOTE_NOT_FOUND'
    throw err
  }
  const prev = quotes[idx]
  const prevStatus = String(prev.status || '').toLowerCase()
  if (['accepted', 'rejected', 'converted'].includes(prevStatus)) {
    const err = new Error('Quote already decided')
    err.status = 409
    err.code = 'ALREADY_DECIDED'
    throw err
  }
  const updated = {
    ...prev,
    status,
    portalDecision: status,
    portalDecisionAt: now,
    portalNote: String(note || '').slice(0, 500),
    updatedAt: now,
  }
  quotes[idx] = updated
  row.quotes = quotes
  row.updatedAt = now
  data.tokens[token] = row
  data.decisions = data.decisions || []
  data.decisions.push({
    id: 'dec_' + Date.now().toString(36),
    token,
    quoteId,
    action: status,
    note: String(note || '').slice(0, 500),
    clientId: row.clientId,
    workspaceId: row.workspaceId || '',
    at: now,
  })
  if (data.decisions.length > 500) data.decisions = data.decisions.slice(-500)
  save(data)
  return { quote: updated, portal: row }
}

export function listRecentDecisions({ workspaceId, limit = 50 } = {}) {
  const data = load()
  let rows = data.decisions || []
  if (workspaceId) rows = rows.filter((d) => String(d.workspaceId || '') === String(workspaceId))
  return rows.slice(-limit).reverse()
}

export function upsertPortalSnapshot(token, patch = {}) {
  const data = load()
  const row = data.tokens[token]
  if (!row) return null
  if (patch.quotes) row.quotes = patch.quotes
  if (patch.invoices) row.invoices = patch.invoices
  if (patch.tickets) row.tickets = patch.tickets
  if (patch.payments) row.payments = patch.payments
  if (patch.company) row.company = { ...row.company, ...patch.company }
  if (patch.client) row.client = { ...row.client, ...patch.client }
  row.updatedAt = new Date().toISOString()
  data.tokens[token] = row
  save(data)
  return row
}

function issueSession(data, account, inviteToken) {
  const sessionToken = 'ps_' + crypto.randomBytes(24).toString('base64url')
  const expires = new Date(Date.now() + 30 * 86400000).toISOString()
  data.sessions[sessionToken] = {
    token: sessionToken,
    email: account.email,
    inviteToken: inviteToken || account.inviteToken,
    clientId: account.clientId || '',
    createdAt: new Date().toISOString(),
    expires,
  }
  // prune expired sessions lightly
  const now = Date.now()
  for (const [k, s] of Object.entries(data.sessions)) {
    if (s.expires && new Date(s.expires).getTime() < now) delete data.sessions[k]
  }
  return { sessionToken, expires }
}

/**
 * Register a customer from a desk-issued magic/invite portal link.
 * Body contract (SPA + client-portal):
 *   { inviteToken, name?, email, pin }
 * Returns { token } session token for secure sign-in (never returns pin).
 */
export function registerFromInviteLink({ inviteToken, name, email, pin }) {
  const emailNorm = normalizeEmail(email)
  if (!emailNorm || !emailNorm.includes('@')) {
    const err = new Error('Enter a valid email address')
    err.status = 400
    err.code = 'INVALID_EMAIL'
    throw err
  }
  if (!validatePin(pin)) {
    const err = new Error('Choose a PIN between 6 and 12 characters')
    err.status = 400
    err.code = 'INVALID_PIN'
    throw err
  }
  const found = getPortalByToken(inviteToken)
  if (!found) {
    const err = new Error('Portal invitation invalid or not found')
    err.status = 404
    err.code = 'INVITE_NOT_FOUND'
    throw err
  }
  if (found.expired) {
    const err = new Error('Portal invitation has expired')
    err.status = 410
    err.code = 'INVITE_EXPIRED'
    throw err
  }
  const portal = found.row
  const expected = normalizeEmail(portal.client?.email)
  if (expected && expected !== emailNorm) {
    const err = new Error('Use the same email address registered with the business that sent this invitation')
    err.status = 403
    err.code = 'EMAIL_MISMATCH'
    throw err
  }

  const data = load()
  const existing = data.accounts[emailNorm]
  if (existing && existing.inviteToken && existing.inviteToken !== inviteToken) {
    // Same email already bound to another invite — allow re-bind only if same clientId
    if (existing.clientId && portal.clientId && String(existing.clientId) !== String(portal.clientId)) {
      const err = new Error('This email already has a portal account for another customer record')
      err.status = 409
      err.code = 'EMAIL_IN_USE'
      throw err
    }
  }

  const { salt, hash } = hashPin(pin)
  const now = new Date().toISOString()
  const account = {
    email: emailNorm,
    name: String(name || portal.client?.name || '').slice(0, 120),
    pinSalt: salt,
    pinHash: hash,
    inviteToken: String(inviteToken),
    clientId: portal.clientId || portal.client?.id || '',
    companyName: portal.company?.name || '',
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  }
  data.accounts[emailNorm] = account

  // Attach registered flag on portal snapshot (no PIN stored on token row)
  const tokenRow = data.tokens[inviteToken]
  if (tokenRow) {
    tokenRow.client = {
      ...(tokenRow.client || {}),
      email: emailNorm,
      name: account.name || tokenRow.client?.name,
      portalRegisteredAt: now,
    }
    tokenRow.updatedAt = now
    data.tokens[inviteToken] = tokenRow
  }

  const { sessionToken, expires } = issueSession(data, account, inviteToken)
  save(data)
  return {
    token: sessionToken,
    expires,
    inviteToken: String(inviteToken),
    email: emailNorm,
    clientId: account.clientId,
  }
}

/** PIN login for client portal. Returns session token. */
export function loginPortalAccount({ email, pin }) {
  const emailNorm = normalizeEmail(email)
  if (!emailNorm || !validatePin(pin)) {
    const err = new Error('Email and PIN are required')
    err.status = 400
    err.code = 'INVALID_CREDENTIALS'
    throw err
  }
  const data = load()
  const account = data.accounts[emailNorm]
  if (!account || !verifyPin(pin, account.pinSalt, account.pinHash)) {
    const err = new Error('Incorrect email or PIN')
    err.status = 401
    err.code = 'AUTH_FAILED'
    throw err
  }
  const invite = account.inviteToken
  const found = invite ? getPortalByToken(invite) : null
  if (found?.expired) {
    const err = new Error('Linked portal invitation has expired — request a new link from the business')
    err.status = 410
    err.code = 'INVITE_EXPIRED'
    throw err
  }
  const { sessionToken, expires } = issueSession(data, account, invite)
  account.lastLoginAt = new Date().toISOString()
  data.accounts[emailNorm] = account
  save(data)
  return {
    token: sessionToken,
    expires,
    inviteToken: invite || null,
    email: emailNorm,
    clientId: account.clientId,
    portal: found && !found.expired ? { token: found.row.token, company: found.row.company, client: found.row.client } : null,
  }
}

export function getSession(sessionToken) {
  const t = String(sessionToken || '').trim()
  if (!t) return null
  const data = load()
  const s = data.sessions[t]
  if (!s) return null
  if (s.expires && new Date(s.expires).getTime() < Date.now()) {
    delete data.sessions[t]
    save(data)
    return null
  }
  return s
}
