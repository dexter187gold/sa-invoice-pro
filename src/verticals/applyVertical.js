/**
 * Apply a locked business-type vertical to the live document and storage.
 * Independent of IT-only defaults once a non-IT type is chosen.
 */
import { getVerticalPack } from './packs.js'

const LOCK_KEY = 'sa_business_type_locked'
const TYPE_KEY = 'sa_business_type'

export function isBusinessTypeLocked() {
  try {
    return localStorage.getItem(LOCK_KEY) === '1'
  } catch {
    return false
  }
}

export function setBusinessTypeLocked(locked) {
  try {
    if (locked) localStorage.setItem(LOCK_KEY, '1')
    else localStorage.removeItem(LOCK_KEY)
  } catch {}
}

/**
 * Apply vertical theme + terminology. Respects lock unless force=true (setup finish).
 * @param {string} businessTypeId
 * @param {{ force?: boolean, lock?: boolean }} [opts]
 */
export function applyVertical(businessTypeId, opts = {}) {
  const { force = false, lock = false } = opts
  if (!force && isBusinessTypeLocked()) {
    const existing = (() => {
      try { return localStorage.getItem(TYPE_KEY) } catch { return null }
    })()
    if (existing && existing !== businessTypeId) {
      return getVerticalPack(existing)
    }
  }

  const pack = getVerticalPack(businessTypeId)
  const root = document.documentElement

  root.setAttribute('data-business-type', pack.id)
  root.setAttribute('data-nav-style', pack.navStyle || 'clean')
  root.setAttribute('data-vertical-theme', pack.themeClass || 'vert-general')

  // Strip previous vert-* classes
  ;[...root.classList].forEach((c) => {
    if (c.startsWith('vert-')) root.classList.remove(c)
  })
  if (pack.themeClass) root.classList.add(pack.themeClass)

  root.style.setProperty('--biz-accent', pack.accent || '#14b8a6')
  root.style.setProperty('--biz-accent-soft', (pack.accent || '#14b8a6') + '22')

  // Terminology hooks for CSS / future UI
  root.style.setProperty('--label-tickets', `'${pack.ticketsLabel}'`)
  root.style.setProperty('--label-products', `'${pack.productsLabel}'`)

  try {
    localStorage.setItem(TYPE_KEY, pack.id)
    localStorage.setItem('sa_vertical_pack', JSON.stringify({
      id: pack.id,
      ticketsLabel: pack.ticketsLabel,
      productsLabel: pack.productsLabel,
      clientsLabel: pack.clientsLabel,
      quotesLabel: pack.quotesLabel,
      documentsLabel: pack.documentsLabel,
      fieldLabel: pack.fieldLabel,
    }))
  } catch {}

  if (lock) setBusinessTypeLocked(true)

  try {
    window.dispatchEvent(new CustomEvent('sa-business-type', { detail: pack }))
    window.dispatchEvent(new CustomEvent('sa-vertical-applied', { detail: pack }))
  } catch {}

  return pack
}

export function readVerticalLabels() {
  try {
    const raw = localStorage.getItem('sa_vertical_pack')
    if (raw) return JSON.parse(raw)
  } catch {}
  return getVerticalPack(localStorage.getItem(TYPE_KEY) || 'it_msp')
}
