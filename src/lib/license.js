import { getSetting, setSetting, getCompany, recoverDeviceLicenseSettings } from './db.js'
import { SA_CONFIG } from '../config.js'

/** Commercial tester trial length (days). Full desk while active. */
export const ALPHA_TRIAL_DAYS = 7
let planRevalidation = null

export async function getHardwareId() {
  let id = await getSetting('hwid', null)
  if (id) return id
  try { id = localStorage.getItem('saip_hwid') } catch {}
  if (id) { await setSetting('hwid', id); return id }
  const raw = [
    navigator.userAgent || '',
    screen.width + 'x' + screen.height,
    String(navigator.hardwareConcurrency || ''),
    (navigator.language || ''),
  ].join('|')
  let h = 0
  for (let i = 0; i < raw.length; i++) h = ((h << 5) - h + raw.charCodeAt(i)) | 0
  id = 'HWID-' + Math.abs(h).toString(16).toUpperCase().padStart(8, '0') + '-' + Math.abs((h * 31) | 0).toString(16).toUpperCase().padStart(4, '0')
  await setSetting('hwid', id)
  try { localStorage.setItem('saip_hwid', id) } catch {}
  return id
}

export async function getServerUrl() {
  let url = ((await getSetting('licenseServerUrl', '')) || '').trim().replace(/\/$/, '')
  if (!url && SA_CONFIG.defaultLicenseServerUrl) {
    url = String(SA_CONFIG.defaultLicenseServerUrl).trim().replace(/\/$/, '')
  }
  return url || ''
}

export async function hasServerProof() {
  const meta = await getSetting('licenseMeta', null)
  return !!(meta && meta.server === true && (meta.activationToken || meta.token))
}

export async function clearLicenseLocal() {
  await setSetting('licenseKey', '')
  await setSetting('licenseMeta', null)
  try { window.dispatchEvent(new Event('sa-license-updated')) } catch {}
}

export async function handshake() {
  const base = await getServerUrl()
  if (!base) return { ok: false, error: 'no_server' }
  try {
    const res = await fetch(base + '/api/health')
    return { ok: res.ok, status: res.status }
  } catch (e) {
    return { ok: false, error: e.message }
  }
}

export async function requestLicense() {
  const base = await getServerUrl()
  const hwid = await getHardwareId()
  if (!base) return { ok: false, error: 'no_server' }
  try {
    const res = await fetch(base + '/api/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hwid }),
    })
    const j = await res.json().catch(() => ({}))
    return { ok: res.ok, ...j }
  } catch (e) {
    return { ok: false, error: e.message }
  }
}

export async function activate(key) {
  const k = String(key || '').trim()
  if (!k) return { ok: false, error: 'Enter a licence key' }
  const base = await getServerUrl()
  if (!base) return { ok: false, error: 'Licence server URL not configured' }
  const hwid = await getHardwareId()
  try {
    const res = await fetch(base + '/api/activate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: k, hwid }),
    })
    const j = await res.json().catch(() => ({}))
    if (!res.ok || j.ok === false) {
      return { ok: false, error: j.error || j.message || 'Activate failed' }
    }
    await setSetting('licenseKey', k)
    await setSetting('licenseMeta', {
      server: true,
      activationToken: j.token || j.activationToken || j.proof || true,
      plan: j.plan || j.planId || j.tier || 'solo',
      activatedAt: new Date().toISOString(),
      remote: j,
    })
    try { window.dispatchEvent(new Event('sa-license-updated')) } catch {}
    return { ok: true, remote: j }
  } catch (e) {
    return { ok: false, error: e.message }
  }
}

export async function revalidateLicense() {
  const key = (await getSetting('licenseKey', '')) || ''
  const base = await getServerUrl()
  if (!base || !key) return { ok: false, licensed: false, reason: 'missing' }
  const hwid = await getHardwareId()
  try {
    const res = await fetch(base + '/api/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, hwid }),
    })
    const j = await res.json().catch(() => ({}))
    const licensed = j.ok === true && (j.licensed === true || j.status === 'licensed' || j.mode === 'licensed')
    if (!licensed) return { ok: false, licensed: false, reason: j.error || 'not_licensed', remote: j }
    const meta = (await getSetting('licenseMeta', null)) || {}
    await setSetting('licenseMeta', {
      ...meta,
      server: true,
      activationToken: j.token || j.activationToken || meta.activationToken || true,
      plan: j.plan || j.planId || meta.plan || 'solo',
      validatedAt: new Date().toISOString(),
    })
    return { ok: true, licensed: true, remote: j }
  } catch (e) {
    const meta = await getSetting('licenseMeta', null)
    const proof = !!(meta && meta.server && (meta.activationToken || meta.token))
    return { ok: proof, licensed: proof, offline: true, error: e.message }
  }
}

export async function fullActivate() {
  return activate(await getSetting('licenseKey', ''))
}

export async function ensureTrialStarted() {
  let trialStart = await getSetting('trialStartedAt', null)
  if (!trialStart) {
    trialStart = new Date().toISOString()
    await setSetting('trialStartedAt', trialStart)
  }
  return trialStart
}

export async function getLicenseStatus() {
  try { await recoverDeviceLicenseSettings?.() } catch {}
  const trialStart = await ensureTrialStarted()
  const key = (await getSetting('licenseKey', '')) || ''
  const meta = await getSetting('licenseMeta', null)
  const token = meta?.activationToken || meta?.token || ''
  const elapsed = (Date.now() - new Date(trialStart).getTime()) / 86400000
  const trialDaysLeft = Math.max(0, Math.ceil(ALPHA_TRIAL_DAYS - elapsed))
  const licensed = !!(key && meta && meta.server === true && (token || meta.activationToken))
  return {
    licensed,
    key: licensed ? key : null,
    meta: licensed ? meta : null,
    plan: licensed ? (meta?.plan || meta?.planId || 'solo') : null,
    trialDaysLeft,
    trialDaysTotal: ALPHA_TRIAL_DAYS,
    trialStartedAt: trialStart,
    serverProof: licensed,
  }
}

export async function getRemoteDeviceStatus() {
  const base = await getServerUrl()
  const hwid = await getHardwareId()
  if (!base) return { ok: false }
  try {
    const res = await fetch(base + '/api/device/' + encodeURIComponent(hwid))
    const j = await res.json().catch(() => ({}))
    return { ok: res.ok, ...j }
  } catch (e) {
    return { ok: false, error: e.message }
  }
}

export async function pingLicenseServer() {
  return handshake()
}
