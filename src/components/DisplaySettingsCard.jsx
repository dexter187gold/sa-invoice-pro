import React, { useState } from 'react'
import { SCREEN_PROFILES, SCREEN_DENSITIES, readScreenProfile, saveScreenProfile } from '../lib/screenProfile'

export default function DisplaySettingsCard({ toast }) {
  const [settings, setSettings] = useState(() => readScreenProfile())
  const selected = SCREEN_PROFILES.find((item) => item.id === settings.profile) || SCREEN_PROFILES[0]
  const apply = (next) => {
    const saved = saveScreenProfile(next)
    setSettings(saved)
    toast?.('Display profile applied', 'success')
  }
  const viewport = typeof window !== 'undefined' ? `${window.innerWidth} × ${window.innerHeight}` : '—'

  return (
    <div className="display-settings form-grid">
      <div>
        <h2 style={{ margin: 0 }}>Screen profile & resolution layout</h2>
        <p className="muted" style={{ margin: '6px 0 0' }}>
          Choose a layout target for common Android, tablet, laptop and desktop screens. The app adapts its content width and controls; it does not change your device's physical display resolution.
        </p>
      </div>
      <div className="display-current card">
        <div><span className="muted" style={{ fontSize: 12 }}>Current device viewport</span><strong>{viewport}</strong></div>
        <div><span className="muted" style={{ fontSize: 12 }}>Selected profile</span><strong>{selected.label}</strong></div>
      </div>
      <label className="label" htmlFor="screen-profile">Target screen profile</label>
      <select id="screen-profile" className="input" value={settings.profile} onChange={(e) => apply({ ...settings, profile: e.target.value })}>
        {SCREEN_PROFILES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select>
      <p className="muted" style={{ margin: '-4px 0 0', fontSize: 12 }}>{selected.target}</p>
      <div>
        <strong>Interface density</strong>
        <div className="display-density-options">
          {SCREEN_DENSITIES.map((item) => (
            <button key={item.id} type="button" className={settings.density === item.id ? 'btn btn-primary' : 'btn btn-outline'}
              aria-pressed={settings.density === item.id} onClick={() => apply({ ...settings, density: item.id })}>
              {item.label}
            </button>
          ))}
        </div>
        <p className="muted" style={{ fontSize: 12, margin: '6px 0 0' }}>{SCREEN_DENSITIES.find((item) => item.id === settings.density)?.hint}</p>
      </div>
      <div className="display-preview card" aria-label="Screen layout preview">
        <div className="display-preview-head"><span>SA INVOICE PRO</span><span>{selected.device.toUpperCase()}</span></div>
        <div className="display-preview-grid"><i /><i /><i /></div>
        <div className="display-preview-lines"><i /><i /><i /><i /></div>
        <span className="muted" style={{ fontSize: 11 }}>Preview of responsive content width and density</span>
      </div>
      <button type="button" className="btn btn-outline" onClick={() => apply({ profile: 'auto', density: 'comfortable' })}>Reset to automatic</button>
    </div>
  )
}
