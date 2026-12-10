/**
 * SA Invoice Pro themes — standard light + standard dark only.
 * Full historical set archived in themes.legacy.js
 */
export const THEMES = [
  {
    id: 'light',
    label: 'Light',
    desc: 'Clean daylight desk — high contrast for workshops and offices',
    vars: {
      '--bg': '#f4f6f8',
      '--bg-elevated': '#ffffff',
      '--card': '#ffffff',
      '--text': '#0f172a',
      '--muted': '#64748b',
      '--border': 'rgba(15,23,42,.12)',
      '--green': '#0d9488',
      '--green-soft': 'rgba(13,148,136,.12)',
      '--danger': '#dc2626',
      '--warn': '#d97706',
    },
  },
  {
    id: 'dark',
    label: 'Dark',
    desc: 'Standard night desk — easy on the eyes after hours',
    vars: {
      '--bg': '#0b1220',
      '--bg-elevated': '#111827',
      '--card': '#111827',
      '--text': '#e5e7eb',
      '--muted': '#94a3b8',
      '--border': 'rgba(148,163,184,.18)',
      '--green': '#2dd4bf',
      '--green-soft': 'rgba(45,212,191,.14)',
      '--danger': '#f87171',
      '--warn': '#fbbf24',
    },
  },
]

const LEGACY_MAP = {
  sniper: 'dark',
  midnight: 'dark',
  aurora: 'dark',
  ocean: 'dark',
  sunset: 'dark',
  forest: 'dark',
  rose: 'dark',
  slate: 'dark',
  sand: 'light',
  neon: 'dark',
  light: 'light',
  dark: 'dark',
}

export function resolveThemeId(id) {
  const raw = String(id || 'light')
  if (THEMES.some((t) => t.id === raw)) return raw
  return LEGACY_MAP[raw] || 'light'
}

export function getTheme(id) {
  const rid = resolveThemeId(id)
  return THEMES.find((t) => t.id === rid) || THEMES[0]
}

export function applyTheme(id) {
  const th = getTheme(id)
  const root = document.documentElement
  root.setAttribute('data-theme', th.id)
  root.classList.toggle('theme-dark', th.id === 'dark')
  root.classList.toggle('theme-light', th.id === 'light')
  for (const [k, v] of Object.entries(th.vars || {})) {
    root.style.setProperty(k, v)
  }
  try {
    localStorage.setItem('sa_global_theme', th.id)
  } catch {}
  return th
}

export function loadSavedTheme() {
  try {
    return applyTheme(localStorage.getItem('sa_global_theme') || 'light')
  } catch {
    return applyTheme('light')
  }
}
