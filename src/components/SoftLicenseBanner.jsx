import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getSoftLicenseState } from '../lib/deviceLicense'

export default function SoftLicenseBanner() {
  const [state, setState] = useState(null)

  useEffect(() => {
    let alive = true
    getSoftLicenseState()
      .then((s) => {
        if (alive) setState(s)
      })
      .catch(() => {})
    const on = () => {
      getSoftLicenseState().then((s) => { if (alive) setState(s) }).catch(() => {})
    }
    window.addEventListener('sa-license-updated', on)
    return () => {
      alive = false
      window.removeEventListener('sa-license-updated', on)
    }
  }, [])

  if (!state?.showBanner || state?.licensed) return null

  const ended = state.level === 'trial_ended_soft'

  return (
    <div
      className="card motion-fade-in"
      role="status"
      style={{
        margin: '0 0 12px',
        padding: '10px 14px',
        borderLeft: ended ? '4px solid #f59e0b' : '4px solid #10b981',
        display: 'flex',
        flexWrap: 'wrap',
        gap: 10,
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ fontSize: 13, minWidth: 0, flex: 1 }}>
        <strong>{ended ? 'Trial ended' : '7-day full trial'}</strong>
        <span className="muted" style={{ marginLeft: 8 }}>
          {state.message}
        </span>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Link className="btn btn-primary btn-sm" to="/license#contribute">
          Donate / support
        </Link>
        <Link className="btn btn-outline btn-sm" to="/license">
          Licence
        </Link>
      </div>
    </div>
  )
}
