import React, { useState } from 'react'
import { THEMES, applyTheme, resolveThemeId } from '../lib/themes'
import FontPicker from './FontPicker'

export default function ThemePicker({ setTheme, toast }) {
  const [themeId, setThemeId] = useState(() => {
    try { return resolveThemeId(localStorage.getItem('sa_global_theme') || 'light') } catch { return 'light' }
  })
  return (
    <div>
      <h3 style={{ marginTop: 0 }}>Appearance</h3>
      <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>
        Two standard looks only: Light for daytime desks, Dark for evening work. Previous colour packs are archived in code for restore if needed.
      </p>
      <div className="theme-grid" style={{ marginBottom: 16, gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))' }}>
        {THEMES.map((th) => (
          <button
            key={th.id}
            type="button"
            className={`theme-swatch ${themeId === th.id ? 'on' : ''}`}
            onClick={() => {
              applyTheme(th.id)
              setThemeId(th.id)
              setTheme?.(th.id)
              toast?.('Theme: ' + th.label, 'success')
            }}
            style={{ ['--t1']: th.vars['--bg'], ['--t2']: th.vars['--green'] }}
          >
            <div className="swatch-bar" />
            <div className="name">{th.label}</div>
            <div className="desc">{th.desc}</div>
          </button>
        ))}
      </div>
      <FontPicker toast={toast} />
    </div>
  )
}
