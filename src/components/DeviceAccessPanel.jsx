import React, { useEffect, useState } from 'react'
import {
  loadGesturePrefs,
  saveGesturePrefs,
  DEFAULT_GESTURE_PREFS,
  loadBioPrefs,
  setupBiometric,
  disableBiometric,
  verifyBiometric,
  biometricSupported,
} from '../lib/deviceAccess'

const GESTURE_OPTIONS = [
  ['swipeMenu', 'Edge swipe right (left edge) → main menu'],
  ['swipeClose', 'Edge swipe left → close menus'],
  ['swipeUpCreate', 'Top-edge swipe up → new invoice'],
  ['swipeDownHome', 'Top-edge swipe down → home'],
  ['twoFingerMenu', 'Two-finger tap → main menu'],
  ['threeFingerCommand', 'Three-finger tap → command centre'],
  ['threeFingerSwipeDownCommand', 'Three-finger swipe down → command centre'],
]

export default function DeviceAccessPanel({ toast, userLabel }) {
  const [gesturePrefs, setGesturePrefs] = useState(() => loadGesturePrefs())
  const [bioPrefs, setBioPrefs] = useState(() => loadBioPrefs())
  const [bioBusy, setBioBusy] = useState(false)
  const [bioOk, setBioOk] = useState(null)
  const bioMatchesAccount = !!(bioPrefs.enabled && bioPrefs.accountLabel === String(userLabel || 'SA Invoice Pro user').trim().toLowerCase())

  useEffect(() => {
    let alive = true
    biometricSupported()
      .then((ok) => { if (alive) setBioOk(!!ok) })
      .catch(() => { if (alive) setBioOk(false) })
    return () => { alive = false }
  }, [])

  return (
    <div className="form-grid">
      <h3 style={{ marginTop: 0 }}>Android / device authentication</h3>
      <p className="muted" style={{ fontSize: 13, marginTop: 0 }}>
        Optional system authentication using fingerprint, face recognition or the device screen-lock credential where supported. Off until you set it up.
        {bioOk === false ? ' This device or browser does not report a supported platform authenticator.' : ''}
        {bioOk === null ? ' Checking device…' : ''}
      </p>
      <p className="muted" style={{ fontSize: 12 }}>
        Status: {bioMatchesAccount ? 'Enabled for this account' : bioPrefs.enabled ? 'Registered to another profile' : 'Not set up'}
        {bioPrefs.setupAt ? ` · since ${new Date(bioPrefs.setupAt).toLocaleString()}` : ''}
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn btn-primary"
          disabled={bioBusy || bioOk === false}
          onClick={async () => {
            setBioBusy(true)
            try {
              const next = await setupBiometric(userLabel || 'SA Invoice Pro user')
              setBioPrefs(next)
              toast?.('Device authentication enabled on this device', 'success')
            } catch (e) {
              toast?.(e?.message || 'Device authentication setup failed', 'error')
            } finally {
              setBioBusy(false)
            }
          }}
        >
          {bioBusy ? 'Waiting…' : bioMatchesAccount ? 'Re-register device authentication' : 'Set up device authentication'}
        </button>
        {bioMatchesAccount ? (
          <>
            <button
              type="button"
              className="btn btn-outline"
              disabled={bioBusy}
              onClick={async () => {
                setBioBusy(true)
                try {
                  await verifyBiometric(userLabel || 'SA Invoice Pro user')
                  toast?.('Device authentication check OK', 'success')
                } catch (e) {
                  toast?.(e?.message || 'Check failed', 'error')
                } finally {
                  setBioBusy(false)
                }
              }}
            >
              Test device unlock
            </button>
            <button
              type="button"
              className="btn btn-outline"
              disabled={bioBusy}
              onClick={() => {
                setBioPrefs(disableBiometric())
                toast?.('Device authentication disabled on this device', 'success')
              }}
            >
              Turn off
            </button>
          </>
        ) : null}
      </div>

      <h3 style={{ marginTop: 20 }}>Gestures (opt-in, intentional)</h3>
      <p className="muted" style={{ fontSize: 13, marginTop: 0 }}>
        Off by default. Single-finger swipes only start from the <strong>screen edge</strong> so normal scrolling is not interrupted.
        Multi-finger gestures work anywhere on the content area (not on buttons or the bottom bar).
      </p>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input
          type="checkbox"
          checked={!!gesturePrefs.enabled}
          onChange={(e) => setGesturePrefs(saveGesturePrefs({ ...gesturePrefs, enabled: e.target.checked }))}
        />
        Enable gesture controls on this device
      </label>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', opacity: gesturePrefs.enabled ? 1 : 0.55 }}>
        <input
          type="checkbox"
          disabled={!gesturePrefs.enabled}
          checked={gesturePrefs.edgeOnly !== false}
          onChange={(e) => setGesturePrefs(saveGesturePrefs({ ...gesturePrefs, edgeOnly: e.target.checked }))}
        />
        Edge-only single-finger swipes (recommended)
      </label>
      {GESTURE_OPTIONS.map(([key, label]) => (
        <label key={key} style={{ display: 'flex', gap: 8, alignItems: 'center', opacity: gesturePrefs.enabled ? 1 : 0.55 }}>
          <input
            type="checkbox"
            disabled={!gesturePrefs.enabled}
            checked={!!gesturePrefs[key]}
            onChange={(e) => setGesturePrefs(saveGesturePrefs({ ...gesturePrefs, [key]: e.target.checked }))}
          />
          {label}
        </label>
      ))}
      <button
        type="button"
        className="btn btn-outline btn-sm"
        onClick={() => setGesturePrefs(saveGesturePrefs({ ...DEFAULT_GESTURE_PREFS }))}
      >
        Reset gestures (all off)
      </button>
    </div>
  )
}
