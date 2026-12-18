import React, { useEffect, useState } from 'react'
import AppLogo from './AppLogo'
import { loadBioPrefs } from '../lib/deviceAccess'

export default function WorkspaceLockScreen({ user, unlock, unlockWithBiometric, onSignOut }) {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const bioPrefs = loadBioPrefs()
  const accountLabel = String(user?.email || user?.name || 'SA Invoice Pro user').trim().toLowerCase()
  const biometricEnabled = !!(bioPrefs.enabled && bioPrefs.publicKey && bioPrefs.accountLabel === accountLabel)

  useEffect(() => {
    const background = document.querySelectorAll('.shell, .mobile-bar, .sa-orb-dock, .desktop-account-actions, .sa-orb-backdrop')
    const previousOverflow = document.body.style.overflow
    background.forEach((node) => { node.inert = true })
    document.body.style.overflow = 'hidden'
    return () => {
      background.forEach((node) => { node.inert = false })
      document.body.style.overflow = previousOverflow
    }
  }, [])

  const trapFocus = (event) => {
    if (event.key !== 'Tab') return
    const items = Array.from(event.currentTarget.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'))
    if (!items.length) { event.preventDefault(); return }
    const first = items[0]
    const last = items[items.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const submit = async (event) => {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await unlock(password)
      setPassword('')
    } catch (err) {
      setError(err?.message || 'Unable to unlock workspace')
    } finally {
      setBusy(false)
    }
  }

  const biometric = async () => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await unlockWithBiometric()
    } catch (err) {
      setError(err?.message || 'Biometric unlock failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="saip-workspace-lock" role="dialog" aria-modal="true" aria-labelledby="saip-lock-title" onKeyDown={trapFocus}>
      <div className="saip-workspace-lock-card">
        <AppLogo size={76} />
        <p className="saip-lock-eyebrow">SECURE WORKSPACE</p>
        <h1 id="saip-lock-title">Workspace locked</h1>
        <p className="saip-lock-copy">Your account and licence are still active. Unlock to continue working.</p>
        <p className="saip-lock-user">{user?.name || user?.email || 'Signed-in profile'}</p>
        <form onSubmit={submit} className="saip-lock-form">
          <label htmlFor="saip-lock-password">Account password</label>
          <input
            id="saip-lock-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            required
            autoFocus
          />
          <button type="submit" className="btn btn-primary" disabled={busy || !password}>
            {busy ? 'Checking…' : 'Unlock workspace'}
          </button>
        </form>
        {biometricEnabled ? (
          <button type="button" className="btn btn-outline saip-lock-biometric" onClick={biometric} disabled={busy}>
            {busy ? 'Waiting…' : 'Unlock with Android device lock'}
          </button>
        ) : null}
        {error ? <p className="saip-lock-error" role="alert">{error}</p> : null}
        <button type="button" className="saip-lock-signout" onClick={onSignOut} disabled={busy}>Sign out instead</button>
      </div>
      <style>{`
        .saip-workspace-lock{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:20px;background:radial-gradient(ellipse at 50% 0%,rgba(16,185,129,.18),transparent 55%),rgba(3,12,10,.96);color:#f8fafc}
        .saip-workspace-lock-card{width:min(100%,420px);display:flex;flex-direction:column;align-items:center;gap:12px;padding:clamp(22px,5vw,36px);border:1px solid rgba(167,243,208,.25);border-radius:24px;background:rgba(15,29,27,.92);box-shadow:0 22px 70px rgba(0,0,0,.45),0 0 35px rgba(16,185,129,.12);text-align:center}
        .saip-lock-eyebrow{margin:4px 0 0;color:#6ee7b7;font-size:12px;font-weight:800;letter-spacing:.14em}
        .saip-workspace-lock h1{margin:0;font-size:clamp(24px,6vw,30px);line-height:1.2}
        .saip-lock-copy{max-width:32ch;margin:0;color:#cbd5e1;font-size:14px;line-height:1.55}
        .saip-lock-user{margin:2px 0 4px;color:#a7f3d0;font-size:13px;overflow-wrap:anywhere}
        .saip-lock-form{width:100%;display:grid;gap:9px;text-align:left}
        .saip-lock-form label{font-size:13px;font-weight:700}
        .saip-lock-form input{width:100%;min-height:50px;padding:12px 14px;border:1px solid rgba(167,243,208,.34);border-radius:12px;background:#0b1715;color:#f8fafc;font:inherit;font-size:16px}
        .saip-lock-form input:focus-visible{outline:3px solid #34d399;outline-offset:2px}
        .saip-lock-form .btn,.saip-lock-biometric{width:100%;min-height:48px;justify-content:center}
        .saip-lock-error{margin:0;color:#fecaca;font-size:13px}
        .saip-lock-signout{min-height:44px;border:0;background:transparent;color:#cbd5e1;text-decoration:underline;font:inherit;cursor:pointer}
        @media(prefers-reduced-motion:reduce){.saip-workspace-lock *{animation:none!important;transition:none!important}}
      `}</style>
    </section>
  )
}
