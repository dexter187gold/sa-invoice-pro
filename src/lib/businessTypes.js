import { applyVertical } from '../verticals/applyVertical.js'

/**
 * SA SME business types — owner catalogue.
 * Each type shares the same desk shell; modules + accent only change emphasis.
 */

export const BUSINESS_TYPES = [
  {
    id: 'it_msp',
    label: 'IT / MSP / Electronics',
    short: 'IT',
    desc: 'Workshops, MSPs, device repair, managed services',
    modules: ['core', 'it', 'jobs', 'documents'],
    accent: '#14b8a6',
    navStyle: 'optic',
  },
  {
    id: 'consulting',
    label: 'Consulting / Professional services',
    short: 'Consulting',
    desc: 'Advisors, freelancers, B2B services',
    modules: ['core', 'consulting', 'jobs', 'documents'],
    accent: '#38bdf8',
    navStyle: 'clean',
  },
  {
    id: 'retail',
    label: 'Retail / POS / Shop',
    short: 'Retail',
    desc: 'Shops, spaza, counter sales, stock',
    modules: ['core', 'retail', 'products'],
    accent: '#f59e0b',
    navStyle: 'shop',
  },
  {
    id: 'trades',
    label: 'Trades / Construction',
    short: 'Trades',
    desc: 'Plumbing, electrical, building, handyman',
    modules: ['core', 'trades', 'jobs', 'field'],
    accent: '#f97316',
    navStyle: 'field',
  },
  {
    id: 'automotive',
    label: 'Automotive / Workshop',
    short: 'Auto',
    desc: 'Fitment centres, mechanics, panel',
    modules: ['core', 'automotive', 'jobs', 'products'],
    accent: '#64748b',
    navStyle: 'field',
  },
  {
    id: 'agriculture',
    label: 'Agriculture / Farming',
    short: 'Agri',
    desc: 'Farms, agri-supply, co-ops',
    modules: ['core', 'agriculture', 'jobs'],
    accent: '#84cc16',
    navStyle: 'clean',
  },
  {
    id: 'hospitality',
    label: 'Hospitality / Food service',
    short: 'Hospitality',
    desc: 'Restaurants, cafés, catering, B&B',
    modules: ['core', 'hospitality', 'retail', 'products'],
    accent: '#fb7185',
    navStyle: 'shop',
  },
  {
    id: 'beauty',
    label: 'Beauty / Salon / Spa',
    short: 'Beauty',
    desc: 'Salons, barbers, wellness',
    modules: ['core', 'health_beauty', 'jobs', 'products'],
    accent: '#e879f9',
    navStyle: 'soft',
  },
  {
    id: 'medical',
    label: 'Medical / Clinic / Health',
    short: 'Medical',
    desc: 'Practices, clinics, allied health',
    modules: ['core', 'medical', 'jobs', 'documents'],
    accent: '#22d3ee',
    navStyle: 'clean',
  },
  {
    id: 'legal',
    label: 'Legal / Attorneys',
    short: 'Legal',
    desc: 'Practices, chambers, legal services',
    modules: ['core', 'legal', 'jobs', 'documents'],
    accent: '#94a3b8',
    navStyle: 'clean',
  },
  {
    id: 'accounting',
    label: 'Accounting / Bookkeeping',
    short: 'Accounting',
    desc: 'Bookkeepers, accountants, tax practices',
    modules: ['core', 'accounting', 'jobs'],
    accent: '#2dd4bf',
    navStyle: 'clean',
  },
  {
    id: 'logistics',
    label: 'Logistics / Transport',
    short: 'Logistics',
    desc: 'Couriers, fleet, owner-drivers',
    modules: ['core', 'logistics', 'jobs', 'field'],
    accent: '#0ea5e9',
    navStyle: 'field',
  },
  {
    id: 'education',
    label: 'Education / Training',
    short: 'Education',
    desc: 'Trainers, academies, tutors',
    modules: ['core', 'education', 'jobs'],
    accent: '#a78bfa',
    navStyle: 'soft',
  },
  {
    id: 'manufacturing',
    label: 'Manufacturing / Workshop',
    short: 'Manufacturing',
    desc: 'Light manufacturing, production',
    modules: ['core', 'manufacturing', 'jobs', 'products'],
    accent: '#78716c',
    navStyle: 'field',
  },
  {
    id: 'property',
    label: 'Property / Facilities',
    short: 'Property',
    desc: 'Facilities, maintenance contracts',
    modules: ['core', 'property', 'jobs', 'field'],
    accent: '#14b8a6',
    navStyle: 'clean',
  },
  {
    id: 'security',
    label: 'Security / Guarding',
    short: 'Security',
    desc: 'Guarding, response, site security',
    modules: ['core', 'security', 'jobs', 'field'],
    accent: '#fbbf24',
    navStyle: 'field',
  },
  {
    id: 'cleaning',
    label: 'Cleaning / Hygiene',
    short: 'Cleaning',
    desc: 'Contract cleaning, hygiene services',
    modules: ['core', 'cleaning', 'jobs', 'field'],
    accent: '#34d399',
    navStyle: 'field',
  },
  {
    id: 'creative',
    label: 'Creative / Media',
    short: 'Creative',
    desc: 'Studios, design, media production',
    modules: ['core', 'creative', 'jobs', 'documents'],
    accent: '#c084fc',
    navStyle: 'soft',
  },
  {
    id: 'nonprofit',
    label: 'Nonprofit / NPO',
    short: 'NPO',
    desc: 'Nonprofits, community organisations',
    modules: ['core', 'nonprofit', 'jobs', 'documents'],
    accent: '#4ade80',
    navStyle: 'soft',
  },
  {
    id: 'other',
    label: 'General business',
    short: 'General',
    desc: 'Mixed service and product businesses',
    modules: ['core', 'jobs'],
    accent: '#94a3b8',
    navStyle: 'clean',
  },
]

const LEGACY_LABEL_MAP = {
  IT: 'it_msp',
  'IT / Electronics': 'it_msp',
  Retail: 'retail',
  Trades: 'trades',
  Automotive: 'automotive',
  Hospitality: 'hospitality',
  Beauty: 'beauty',
  Medical: 'medical',
  Legal: 'legal',
  Consulting: 'consulting',
}

export function getBusinessType(idOrLabel) {
  const key = String(idOrLabel || '').trim()
  if (!key) return BUSINESS_TYPES.find((t) => t.id === 'it_msp')
  const byId = BUSINESS_TYPES.find((t) => t.id === key)
  if (byId) return byId
  const mapped = LEGACY_LABEL_MAP[key]
  if (mapped) return BUSINESS_TYPES.find((t) => t.id === mapped)
  const byLabel = BUSINESS_TYPES.find((t) => t.label === key || t.short === key)
  return byLabel || BUSINESS_TYPES.find((t) => t.id === 'other')
}

export function businessTypeOptions() {
  return BUSINESS_TYPES.map((t) => ({ value: t.id, label: t.label, desc: t.desc }))
}

export function applyBusinessType(idOrLabel, opts = {}) {
  const type = getBusinessType(idOrLabel)
  try {
    applyVertical(type.id, { force: !!opts.force, lock: !!opts.lock })
  } catch {
    const root = document.documentElement
    root.setAttribute('data-business-type', type.id)
    root.setAttribute('data-nav-style', type.navStyle)
    root.style.setProperty('--biz-accent', type.accent)
    root.style.setProperty('--biz-accent-soft', type.accent + '22')
    try { localStorage.setItem('sa_business_type', type.id) } catch {}
  }
  try {
    window.dispatchEvent(new CustomEvent('sa-business-type', { detail: type }))
  } catch {}
  return type
}

export function loadSavedBusinessType(company) {
  try {
    const fromCompany = company?.businessType
    const fromLs = localStorage.getItem('sa_business_type')
    return applyBusinessType(fromCompany || fromLs || 'it_msp')
  } catch {
    return applyBusinessType('it_msp')
  }
}
