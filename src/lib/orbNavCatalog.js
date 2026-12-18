/**
 * Backend source of truth for categorised orb / command navigation.
 * Frontend (ChatGPT) renders UI only — filter with getOrbNavCatalog().
 *
 * Licence rules stay in accessControl.canAccessPath; vertical labels from packs.
 */
import { canAccessPath } from './accessControl.js'
import { getVerticalPack } from '../verticals/packs.js'

/** @typedef {{ id: string, icon: string, label: string, order: number }} OrbCategory */
/** @typedef {{ id: string, to: string, icon: string, label: string, categoryId: string, primary?: boolean, end?: boolean }} OrbNavItem */

/** Fixed category shells (labels can be overridden per vertical later). */
export const ORB_CATEGORIES = [
  { id: 'home', icon: '⌂', label: 'Home', order: 10 },
  { id: 'money', icon: '📄', label: 'Money', order: 20 },
  { id: 'work', icon: '🎫', label: 'Work', order: 30 },
  { id: 'clients', icon: '👤', label: 'Clients', order: 40 },
  { id: 'books', icon: '📒', label: 'Books', order: 50 },
  { id: 'desk', icon: '⚙️', label: 'Desk', order: 60 },
]

/**
 * Canonical routes for the orb. Primary = large chip inside category drill-in.
 * Do not add gesture-only shortcuts outside categories — frontend must nest these.
 */
export const ORB_NAV_ITEMS = [
  // Home
  { id: 'home', to: '/', icon: '⌂', label: 'Home', categoryId: 'home', primary: true, end: true },
  { id: 'dashboard', to: '/dashboard', icon: '📊', label: 'Dashboard', categoryId: 'home', primary: true },
  { id: 'reports', to: '/reports', icon: '📈', label: 'Reports', categoryId: 'home' },
  { id: 'inbox-home', to: '/inbox', icon: '💬', label: 'Messages', categoryId: 'home' },

  // Money
  { id: 'invoices', to: '/invoices', icon: '📄', label: 'Invoices', categoryId: 'money', primary: true },
  { id: 'invoice-new', to: '/invoices/new', icon: '➕', label: 'Create invoice', categoryId: 'money', primary: true },
  { id: 'quotes', to: '/quotes', icon: '📝', label: 'Quotes', categoryId: 'money', primary: true },
  { id: 'quote-new', to: '/quotes/new', icon: '✍️', label: 'Create quote', categoryId: 'money' },
  { id: 'payments', to: '/payments', icon: '💳', label: 'Payments', categoryId: 'money', primary: true },
  { id: 'recurring', to: '/recurring', icon: '🔁', label: 'Recurring invoices', categoryId: 'money' },
  { id: 'bank', to: '/bank', icon: '🏦', label: 'Bank import & matching', categoryId: 'money' },
  { id: 'wa-chase', to: '/wa-chase', icon: '📲', label: 'WhatsApp follow-ups', categoryId: 'money' },
  { id: 'wa-templates', to: '/wa-templates', icon: '💬', label: 'Message templates', categoryId: 'money' },

  // Work (labels adjusted by vertical pack)
  { id: 'tickets', to: '/tickets', icon: '🎫', label: 'Job cards', categoryId: 'work', primary: true },
  { id: 'tickets-bill', to: '/tickets/bill', icon: '🧾', label: 'Bill multiple job cards', categoryId: 'work' },
  { id: 'field', to: '/field', icon: '🔧', label: 'Technician workspace', categoryId: 'work', primary: true },
  { id: 'products', to: '/products', icon: '📦', label: 'Products', categoryId: 'work', primary: true },
  { id: 'documents', to: '/documents', icon: '📁', label: 'Documents', categoryId: 'work' },

  // Clients
  { id: 'clients', to: '/clients', icon: '👤', label: 'Clients', categoryId: 'clients', primary: true },
  { id: 'portal-admin', to: '/portal-admin', icon: '🌐', label: 'Client portal management', categoryId: 'clients' },
  { id: 'inbox-clients', to: '/inbox', icon: '✉️', label: 'Client messages', categoryId: 'clients' },

  // Books
  { id: 'expenses', to: '/expenses', icon: '💸', label: 'Expenses', categoryId: 'books', primary: true },
  { id: 'accounting', to: '/accounting', icon: '📒', label: 'Accounting', categoryId: 'books', primary: true },
  { id: 'petty-cash', to: '/petty-cash', icon: '💵', label: 'Petty cash', categoryId: 'books' },
  { id: 'employees', to: '/employees', icon: '👥', label: 'Employees', categoryId: 'books' },
  { id: 'payroll', to: '/payroll', icon: '🧾', label: 'Payroll', categoryId: 'books' },

  // Desk
  { id: 'settings', to: '/settings', icon: '⚙️', label: 'Settings', categoryId: 'desk', primary: true },
  { id: 'license', to: '/license', icon: '🔑', label: 'License & plans', categoryId: 'desk', primary: true },
  { id: 'privacy', to: '/privacy', icon: '🔒', label: 'Privacy & POPIA', categoryId: 'desk' },
  { id: 'support', to: '/support', icon: '🛟', label: 'Help & support', categoryId: 'desk' },
  { id: 'about', to: '/about', icon: 'ⓘ', label: 'About SA Invoice Pro', categoryId: 'desk' },
  { id: 'content-studio', to: '/content-studio', icon: '🧩', label: 'Content Studio', categoryId: 'desk' },
  { id: 'owner-console', to: '/owner-console', icon: '🛡️', label: 'Owner console', categoryId: 'desk' },
]

function applyVerticalLabels(item, pack) {
  if (!pack) return item
  if (item.to === '/tickets') return { ...item, label: pack.ticketsLabel || item.label }
  if (item.to === '/field') return { ...item, label: pack.fieldLabel || item.label }
  if (item.to === '/products') return { ...item, label: pack.productsLabel || item.label }
  if (item.to === '/documents') return { ...item, label: pack.documentsLabel || item.label }
  if (item.to === '/clients') return { ...item, label: pack.clientsLabel || item.label }
  if (item.to === '/quotes') return { ...item, label: pack.quotesLabel || item.label }
  if (item.to === '/tickets/bill') {
    return { ...item, label: `Bill multiple ${(pack.ticketsLabel || 'job cards').toLowerCase()}` }
  }
  return item
}

/**
 * Licence- and role-filtered catalog for the orb.
 *
 * @param {{ status?: object, isOwner?: boolean, businessTypeId?: string }} [opts]
 * @returns {{ categories: Array<OrbCategory & { items: OrbNavItem[], primaryItems: OrbNavItem[] }>, items: OrbNavItem[] }}
 */
export function getOrbNavCatalog(opts = {}) {
  const { status = null, isOwner = false, businessTypeId } = opts
  let pack = null
  try {
    pack = getVerticalPack(businessTypeId || (typeof localStorage !== 'undefined' && localStorage.getItem('sa_business_type')) || 'it_msp')
  } catch {
    pack = null
  }

  const items = ORB_NAV_ITEMS
    .map((item) => applyVerticalLabels(item, pack))
    .filter((item) => canAccessPath(item.to, status, isOwner))

  const byCat = new Map()
  for (const cat of ORB_CATEGORIES) {
    byCat.set(cat.id, [])
  }
  for (const item of items) {
    const list = byCat.get(item.categoryId)
    if (list) list.push(item)
    else {
      // Unknown category — attach to desk
      byCat.get('desk').push(item)
    }
  }

  const categories = ORB_CATEGORIES
    .map((cat) => {
      const catItems = byCat.get(cat.id) || []
      return {
        ...cat,
        // Work category title follows vertical when pack exists
        label: cat.id === 'work' && pack?.ticketsLabel ? pack.ticketsLabel.split(' ')[0] === 'Job' ? 'Work' : pack.ticketsLabel : cat.label,
        items: catItems,
        primaryItems: catItems.filter((i) => i.primary),
      }
    })
    .filter((cat) => cat.items.length > 0)
    .sort((a, b) => a.order - b.order)

  // Cleaner work label: keep "Work" as category; item labels already verticalised
  for (const cat of categories) {
    if (cat.id === 'work') cat.label = 'Work'
  }

  return { categories, items }
}

/** Flat list of allowed paths (for tests / guards). */
export function getOrbAllowedPaths(opts = {}) {
  return getOrbNavCatalog(opts).items.map((i) => i.to)
}
