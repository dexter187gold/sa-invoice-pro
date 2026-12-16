/**
 * Device access prefs — biometrics + gestures are OFF until the user enables them.
 * Gestures are intentional (edge / multi-finger) so they do not fight scrolling.
 */
const GESTURE_KEY = 'sa_gesture_prefs_v1'
const BIO_KEY = 'sa_biometric_prefs_v1'
const GESTURE_MIGRATION = 'sa_gesture_force_off_v6401'

export const DEFAULT_GESTURE_PREFS = {
  enabled: false,
  swipeMenu: false,
  swipeClose: false,
  swipeUpCreate: false,
  swipeDownHome: false,
  twoFingerMenu: false,
  threeFingerCommand: false,
  threeFingerSwipeDownCommand: false,
  edgeOnly: true,
  hapticHint: true,
}

export const DEFAULT_BIO_PREFS = {
  enabled: false,
  credentialId: null,
  publicKey: null,
  setupAt: null,
}

function forceOffLegacyGesturesOnce() {
  try {
    if (localStorage.getItem(GESTURE_MIGRATION) === '1') return
    localStorage.setItem(GESTURE_KEY, JSON.stringify({ ...DEFAULT_GESTURE_PREFS }))
    localStorage.setItem(GESTURE_MIGRATION, '1')
  } catch {}
}

export function loadGesturePrefs() {
  forceOffLegacyGesturesOnce()
  try {
    return { ...DEFAULT_GESTURE_PREFS, ...JSON.parse(localStorage.getItem(GESTURE_KEY) || '{}') }
  } catch {
    return { ...DEFAULT_GESTURE_PREFS }
  }
}

export function saveGesturePrefs(prefs) {
  const next = { ...DEFAULT_GESTURE_PREFS, ...prefs }
  localStorage.setItem(GESTURE_KEY, JSON.stringify(next))
  try {
    window.dispatchEvent(new CustomEvent('sa-gesture-prefs', { detail: next }))
  } catch {}
  return next
}

export function loadBioPrefs() {
  try {
    return { ...DEFAULT_BIO_PREFS, ...JSON.parse(localStorage.getItem(BIO_KEY) || '{}') }
  } catch {
    return { ...DEFAULT_BIO_PREFS }
  }
}

export function saveBioPrefs(prefs) {
  const next = { ...DEFAULT_BIO_PREFS, ...prefs }
  localStorage.setItem(BIO_KEY, JSON.stringify(next))
  return next
}

export async function biometricSupported() {
  try {
    if (!window.PublicKeyCredential) return false
    if (typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      return !!(await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
    }
    return true
  } catch {
    return false
  }
}

function bufToB64(buf) {
  const bytes = new Uint8Array(buf)
  let s = ''
  bytes.forEach((b) => { s += String.fromCharCode(b) })
  return btoa(s)
}

function b64ToBuf(b64) {
  const s = atob(b64)
  const bytes = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i)
  return bytes.buffer
}

function normalizeAccountLabel(value) {
  return String(value || '').trim().toLowerCase()
}

function b64Url(buf) {
  return bufToB64(buf).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function derEcdsaToRaw(input, width = 32) {
  const bytes = new Uint8Array(input)
  let offset = 2
  if (bytes[1] & 0x80) offset += (bytes[1] & 0x7f)
  if (bytes[offset++] !== 0x02) throw new Error('Invalid biometric signature')
  const rLength = bytes[offset++]
  let r = bytes.slice(offset, offset + rLength)
  offset += rLength
  if (bytes[offset++] !== 0x02) throw new Error('Invalid biometric signature')
  const sLength = bytes[offset++]
  let ss = bytes.slice(offset, offset + sLength)
  while (r.length > width && r[0] === 0) r = r.slice(1)
  while (ss.length > width && ss[0] === 0) ss = ss.slice(1)
  if (r.length > width || ss.length > width) throw new Error('Invalid biometric signature length')
  const raw = new Uint8Array(width * 2)
  raw.set(r, width - r.length)
  raw.set(ss, width * 2 - ss.length)
  return raw
}

export async function setupBiometric(userLabel = 'SA Invoice Pro user') {
  if (!(await biometricSupported())) {
    throw new Error('Biometrics are not available on this device or browser')
  }
  const userId = crypto.getRandomValues(new Uint8Array(16))
  const challenge = crypto.getRandomValues(new Uint8Array(32))
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: { name: 'SA Invoice Pro', id: location.hostname },
      user: { id: userId, name: userLabel, displayName: userLabel },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
      timeout: 60000,
      attestation: 'none',
    },
  })
  if (!cred) throw new Error('Device authentication setup was cancelled')
  const publicKey = cred.response?.getPublicKey?.()
  const algorithm = cred.response?.getPublicKeyAlgorithm?.()
  if (!publicKey || algorithm !== -7) {
    throw new Error('This browser cannot securely verify the device credential. Update Chrome or use your account password.')
  }
  return saveBioPrefs({
    enabled: true,
    credentialId: bufToB64(cred.rawId),
    publicKey: bufToB64(publicKey),
    accountLabel: normalizeAccountLabel(userLabel),
    setupAt: new Date().toISOString(),
  })
}

export async function verifyBiometric(expectedAccountLabel) {
  const prefs = loadBioPrefs()
  if (!prefs.accountLabel || prefs.accountLabel !== normalizeAccountLabel(expectedAccountLabel)) {
    throw new Error('Device authentication is not registered for this account. Re-register it in Settings.')
  }
  if (!prefs.enabled || !prefs.credentialId || !prefs.publicKey) {
    throw new Error('Secure device authentication is not set up on this device')
  }
  const challenge = crypto.getRandomValues(new Uint8Array(32))
  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge,
      timeout: 60000,
      userVerification: 'required',
      allowCredentials: [{
        type: 'public-key',
        id: b64ToBuf(prefs.credentialId),
        transports: ['internal'],
      }],
    },
  })
  if (!assertion) throw new Error('Device authentication was cancelled')
  if (bufToB64(assertion.rawId) !== prefs.credentialId) throw new Error('Unexpected device credential')

  const response = assertion.response
  const clientDataBytes = new Uint8Array(response.clientDataJSON)
  const clientData = JSON.parse(new TextDecoder().decode(clientDataBytes))
  if (clientData.type !== 'webauthn.get' || clientData.challenge !== b64Url(challenge.buffer) || clientData.origin !== location.origin || clientData.crossOrigin === true) {
    throw new Error('Device authentication origin or challenge did not match')
  }

  const authData = new Uint8Array(response.authenticatorData)
  if (authData.length < 37) throw new Error('Invalid authenticator response')
  const expectedRpHash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(location.hostname)))
  for (let i = 0; i < 32; i++) if (authData[i] !== expectedRpHash[i]) throw new Error('Device credential belongs to another app origin')
  const flags = authData[32]
  if (!(flags & 0x01) || !(flags & 0x04)) throw new Error('Device did not confirm user presence and verification')

  const clientHash = new Uint8Array(await crypto.subtle.digest('SHA-256', clientDataBytes))
  const signed = new Uint8Array(authData.length + clientHash.length)
  signed.set(authData)
  signed.set(clientHash, authData.length)
  const publicKey = await crypto.subtle.importKey('spki', b64ToBuf(prefs.publicKey), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
  const signature = derEcdsaToRaw(response.signature)
  const valid = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, publicKey, signature, signed)
  if (!valid) throw new Error('Device authentication signature could not be verified')
  return true
}

export function disableBiometric() {
  return saveBioPrefs({ enabled: false, credentialId: null, publicKey: null, accountLabel: null, setupAt: null })
}
