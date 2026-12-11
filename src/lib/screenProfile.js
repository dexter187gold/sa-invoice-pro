const KEY = 'saip_screen_profile_v1'

export const SCREEN_PROFILES = [
  { id: 'auto', label: 'Automatic', device: 'auto', width: '100%', target: 'Uses the actual available screen width and responsive breakpoints.' },
  { id: 'android-360', label: 'Android compact · 360 × 800', device: 'android', width: '360px', target: 'Compact Android phones and smaller viewports.' },
  { id: 'android-390', label: 'Android standard · 390 × 844', device: 'android', width: '390px', target: 'Common modern Android phone layout.' },
  { id: 'android-412', label: 'Android large · 412 × 915', device: 'android', width: '412px', target: 'Larger Android phones.' },
  { id: 'android-430', label: 'Android XL · 430 × 932', device: 'android', width: '430px', target: 'Large-screen Android phones.' },
  { id: 'tablet-768', label: 'Tablet · 768 × 1024', device: 'tablet', width: '768px', target: 'Portrait tablet layout.' },
  { id: 'desktop-1280', label: 'Desktop · 1280 × 720', device: 'desktop', width: '1280px', target: 'Compact laptop and HD desktop.' },
  { id: 'desktop-1366', label: 'Desktop · 1366 × 768', device: 'desktop', width: '1366px', target: 'Common laptop screen.' },
  { id: 'desktop-1440', label: 'Desktop · 1440 × 900', device: 'desktop', width: '1440px', target: 'Common desktop and laptop workspace.' },
  { id: 'desktop-1600', label: 'Desktop · 1600 × 900', device: 'desktop', width: '1600px', target: 'Wide desktop workspace.' },
  { id: 'desktop-1920', label: 'Desktop · 1920 × 1080', device: 'desktop', width: '1920px', target: 'Full HD desktop workspace.' },
]

export const SCREEN_DENSITIES = [
  { id: 'comfortable', label: 'Comfortable', hint: 'Larger touch targets and more breathing room.' },
  { id: 'compact', label: 'Compact', hint: 'More rows and information on screen.' },
]

function normalize(value) {
  const profile = SCREEN_PROFILES.some((item) => item.id === value?.profile)
    ? value.profile
    : 'auto'
  const density = SCREEN_DENSITIES.some((item) => item.id === value?.density)
    ? value.density
    : 'comfortable'
  return { profile, density }
}

export function readScreenProfile() {
  try {
    return normalize(JSON.parse(localStorage.getItem(KEY) || '{}'))
  } catch {
    return { profile: 'auto', density: 'comfortable' }
  }
}

export function saveScreenProfile(value = {}) {
  const next = normalize(value)
  const profile = SCREEN_PROFILES.find((item) => item.id === next.profile) || SCREEN_PROFILES[0]
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch {}
  try {
    const root = document.documentElement
    root.dataset.screenProfile = profile.id
    root.dataset.screenDevice = profile.device
    root.dataset.screenDensity = next.density
    root.style.setProperty('--saip-design-width', profile.width)
    root.dispatchEvent(new CustomEvent('sa-screen-profile', { detail: next }))
  } catch {}
  try { window.dispatchEvent(new CustomEvent('sa-screen-profile', { detail: next })) } catch {}
  return next
}

export function applyScreenProfileOnBoot() {
  return saveScreenProfile(readScreenProfile())
}
