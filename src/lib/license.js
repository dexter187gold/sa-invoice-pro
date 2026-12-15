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

export async function setServerUrl(url) {
  await setSetting('licenseServerUrl', String(url || '').trim().replace(/\/$/, ''))
}

export async function getLicenseKey() {
  return (await getSetting('licenseKey', '')) || ''
}

export async function setLicenseKey(key) {
  await setSetting('licenseKey', String(key || '').trim())
}

export async function getLicenseMeta() {
  return (await getSetting('licenseMeta', null)) || null
}

export async function setLicenseMeta(meta) {
  await setSetting('licenseMeta', meta || null)
}

export async function clearLicense() {
  await setSetting('licenseKey', '')
  await setSetting('licenseMeta', null)
  try { window.dispatchEvent(new Event('sa-license-updated')) } catch {}
}

export async function ensureTrialStarted() {
  let trialStart = await getSetting('trialStartedAt', null)
  if (!trialStart) {
    trialStart = new Date().toISOString()
    await setSetting('trialStartedAt', trialStart)
  }
  return trialStart
}

/**
 * Primary status used by access control and banners.
 * Trial: full desk for ALPHA_TRIAL_DAYS. Licensed: server-proof key.
 */
export async function getLicenseStatus() {
  await recoverDeviceLicenseSettings?.().catch?.(() => {})
  const trialStart = await ensureTrialStarted()
  const key = (await getLicenseKey()) || ''
  const meta = await getLicenseMeta()
  const token = meta?.activationToken || meta?.token || ''
  const elapsed = (Date.now() - new Date(trialStart).getTime()) / 86400000
  const trialDaysLeft = Math.max(0, Math.ceil(ALPHA_TRIAL_DAYS - elapsed))

  const licensed = !!(key && meta && meta.server === true && (token || meta.activationToken))

  if (licensed && (!meta.plan || String(meta.plan).toLowerCase() === 'standard')) {
    // keep as-is
  }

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

export async function activateLicense(key, opts = {}) {
  const k = String(key || '').trim()
  if (!k) return { ok: false, error: 'Enter a licence key' }
  const base = await getServerUrl()
  if (!base) return { ok: false, error: 'Licence server URL not configured' }
  const hwid = await getHardwareId()
  try {
    const res = await fetch(`${base}/api/activate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: k, hwid, ...opts }),
    })
    const j = await res.json().catch(() => ({}))
    if (!res.ok || j.ok === false) {
      return { ok: false, error: j.error || j.message || `Activate failed (${res.status})` }
    }
    await setLicenseKey(k)
    await setLicenseMeta({
      server: true,
      activationToken: j.token || j.activationToken || j.proof || true,
      plan: j.plan || j.planId || j.tier || 'solo',
      activatedAt: new Date().toISOString(),
      remote: j,
    })
    try { window.dispatchEvent(new Event('sa-license-updated')) } catch {}
    return { ok: true, remote: j }
  } catch (e) {
    return { ok: false, error: e?.message || String(e) }
  }
}

export async function validateLicenseRemote() {
  const key = await getLicenseKey()
  const base = await getServerUrl()
  if (!base || !key) return { ok: false, licensed: false, reason: 'missing' }
  const hwid = await getHardwareId()
  try {
    const res = await fetch(`${base}/api/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, hwid }),
    })
    const j = await res.json().catch(() => ({}))
    const licensed = j.ok === true && (j.licensed === true || j.status === 'licensed' || j.mode === 'licensed')
    if (!licensed) {
      return { ok: false, licensed: false, reason: j.error || 'not_licensed', remote: j }
    }
    const meta = await getLicenseMeta() || {}
    await setLicenseMeta({
      ...meta,
      server: true,
      activationToken: j.token || j.activationToken || meta.activationToken || true,
      plan: j.plan || j.planId || meta.plan || 'solo',
      validatedAt: new Date().toISOString(),
    })
    return { ok: true, licensed: true, remote: j }
  } catch (e) {
    const meta = await getLicenseMeta()
    const proof = !!(meta && meta.server && (meta.activationToken || meta.token))
    return { ok: proof, licensed: proof, offline: true, error: e.message }
  }
}
