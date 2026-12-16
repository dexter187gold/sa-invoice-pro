import { getVerticalPack } from '../verticals/packs.js'
/** Module-specific onboarding steps for completed SME verticals */
import { getBusinessType } from './businessTypes.js'
import { CATALOG_PACKS, TYPE_PACK_MAP, packsForBusiness } from './installCatalogPacks.js'
import * as db from './db.js'

export const MODULE_SETUP = {
  it_msp: {
    packKey: 'it',
    title: 'IT / electronics workspace',
    intro: 'Prep the desk for job cards, device work and document studio.',
    checklist: [
      'Install the IT service & parts pack',
      'Fill workshop hours and support email under Company Details',
      'Use Documents for assessments and tech diagnose reports',
      'Tickets for job cards with device intake',
    ],
    defaults: { defaultSupportType: 'workshop', suggestVat: true },
    routes: [
      { to: '/tickets', label: 'Job cards' },
      { to: '/documents', label: 'Document studio' },
      { to: '/products', label: 'Catalog' },
    ],
  },
  retail: {
    packKey: 'retail',
    title: 'Retail / shop workspace',
    intro: 'Counter sales, stock and simple returns paperwork.',
    checklist: [
      'Install the Retail product & service pack',
      'Set trading hours and till label under Company Details',
      'Use Products for stock levels',
      'Documents for return note / till variance when needed',
    ],
    defaults: { defaultSupportType: 'workshop', suggestVat: true },
    routes: [
      { to: '/products', label: 'Products & stock' },
      { to: '/invoices', label: 'Invoices' },
      { to: '/payments', label: 'Payments' },
    ],
  },
  trades: {
    packKey: 'trades',
    title: 'Trades / construction workspace',
    intro: 'Call-outs, labour, materials and site paperwork.',
    checklist: [
      'Install the Trades labour & materials pack',
      'Set service area and call-out note under Company Details',
      'Job cards default to on-site / call-out',
      'Documents for site instruction and practical completion',
    ],
    defaults: { defaultSupportType: 'onsite', suggestVat: true },
    routes: [
      { to: '/tickets', label: 'Job cards' },
      { to: '/quotes', label: 'Quotes' },
      { to: '/products', label: 'Materials' },
    ],
  },
  automotive: {
    packKey: 'automotive',
    title: 'Automotive / workshop workspace',
    intro: 'Diagnostics, labour, parts and vehicle job cards.',
    checklist: [
      'Install the Automotive service & parts pack',
      'Set bay hours and bay count under Company Details',
      'Job cards default to workshop / vehicle',
      'Documents for authority to repair and QC handover',
    ],
    defaults: { defaultSupportType: 'workshop', suggestVat: true },
    routes: [
      { to: '/tickets', label: 'Vehicle jobs' },
      { to: '/products', label: 'Parts' },
      { to: '/documents', label: 'Repair docs' },
    ],
  },
  hospitality: {
    packKey: 'hospitality',
    title: 'Hospitality workspace',
    intro: 'Bookings, menu items and function invoicing.',
    checklist: [
      'Load menu and function packages',
      'Track bookings and deposits',
      'Invoices for events and account clients',
    ],
    defaults: { suggestVat: true },
    routes: [
      { to: '/tickets', label: 'Bookings' },
      { to: '/products', label: 'Menu & stock' },
      { to: '/invoices', label: 'Invoices' },
    ],
  },
  health_beauty: {
    packKey: 'health_beauty',
    title: 'Beauty & salon workspace',
    intro: 'Appointments, treatments and retail product sales.',
    checklist: [
      'List treatments and durations',
      'Add retail product stock',
      'Use Appointments for the day book',
    ],
    defaults: { suggestVat: true },
    routes: [
      { to: '/tickets', label: 'Appointments' },
      { to: '/products', label: 'Treatments & retail' },
      { to: '/clients', label: 'Clients' },
    ],
  },
  medical: {
    packKey: 'medical',
    title: 'Clinic workspace',
    intro: 'Visits, procedures and careful patient invoicing.',
    checklist: [
      'Set practice details',
      'Catalog procedures',
      'Respect Privacy & POPIA settings',
    ],
    defaults: { suggestVat: false },
    routes: [
      { to: '/tickets', label: 'Visits' },
      { to: '/clients', label: 'Patients' },
      { to: '/invoices', label: 'Invoices' },
    ],
  },
  legal: {
    packKey: 'legal',
    title: 'Legal workspace',
    intro: 'Matters, fee items and professional invoices.',
    checklist: [
      'Set firm details carefully',
      'Use Matters for case tracking',
      'Quotes for fee estimates',
    ],
    defaults: { suggestVat: false },
    routes: [
      { to: '/tickets', label: 'Matters' },
      { to: '/quotes', label: 'Fee estimates' },
      { to: '/invoices', label: 'Invoices' },
    ],
  },
  consulting: {
    packKey: 'consulting',
    title: 'Consulting workspace',
    intro: 'Quotes, engagements and statements of work.',
    checklist: [
      'Set service rates and retainers',
      'Use Quotes for proposals',
      'Track engagements',
      'Documents for statement of work and status notes',
    ],
    defaults: { defaultSupportType: 'remote', suggestVat: false },
    routes: [
      { to: '/quotes', label: 'Quotes' },
      { to: '/tickets', label: 'Engagements' },
      { to: '/documents', label: 'SOW & notes' },
    ],
  },
}

/** Resolve catalog pack keys for a business type (TYPE_PACK_MAP is source of truth). */
export function catalogPackKeysForType(businessTypeId) {
  const type = getBusinessType(businessTypeId)
  const fromMap = packsForBusiness(type)
  if (fromMap.length) return fromMap
  const legacyKey = type.id === 'beauty' ? 'health_beauty' : type.id === 'it_msp' ? 'it' : type.id
  if (CATALOG_PACKS[legacyKey]) return [legacyKey]
  return []
}

export function moduleSetupForType(businessTypeId) {
  const type = getBusinessType(businessTypeId)
  const id = type.id === 'beauty' ? 'health_beauty' : type.id
  const legacy = MODULE_SETUP[id] || MODULE_SETUP[type.id] || null
  const pack = getVerticalPack(type.id)
  const packKeys = catalogPackKeysForType(type.id)
  return {
    packKey: packKeys[0] || legacy?.packKey || null,
    packKeys,
    title: pack.setupTitle || legacy?.title || type.label,
    intro: pack.setupIntro || legacy?.intro || type.desc,
    checklist: pack.checklist || legacy?.checklist || [],
    defaults: legacy?.defaults || { suggestVat: true },
    routes: pack.primaryRoutes || legacy?.routes || [],
    verticalId: pack.id,
  }
}

/** @param {object|null|undefined} company */
export function hasCatalogPackInstalled(company) {
  return !!(company && company.catalogPackInstalledAt)
}

/**
 * True when company already installed a catalog for the same business type.
 * @param {object|null|undefined} company
 * @param {string} businessTypeId
 */
export function catalogAlreadyInstalledForType(company, businessTypeId) {
  if (!hasCatalogPackInstalled(company)) return false
  const installedType = company.catalogPackBusinessType || company.businessType
  if (!installedType) return true
  return String(installedType) === String(getBusinessType(businessTypeId).id)
}

/**
 * Persist install stamp on the active company (backend record for UI).
 * Does not change businessType / lock fields.
 */
async function stampCompanyCatalogInstall({ businessTypeId, packKeys, label, itemCount }) {
  try {
    const existing = await db.getCompany()
    if (!existing) return null
    const stamp = {
      id: existing.id,
      catalogPackInstalledAt: new Date().toISOString(),
      catalogPackKeys: packKeys,
      catalogPackLabel: label,
      catalogPackItemCount: itemCount,
      catalogPackBusinessType: businessTypeId,
    }
    return await db.saveCompany(stamp)
  } catch (e) {
    console.warn('[moduleSetup] catalog stamp failed', e)
    return null
  }
}

/**
 * Install all catalog packs mapped to this business type.
 *
 * @param {string} businessTypeId
 * @param {{ force?: boolean }} [opts] force=true re-runs pack even if already stamped (may duplicate preset rows)
 */
export async function installModulePack(businessTypeId, opts = {}) {
  const { force = false } = opts
  const type = getBusinessType(businessTypeId)
  const keys = catalogPackKeysForType(type.id)
  if (!keys.length) {
    return {
      ok: false,
      n: 0,
      code: 'no_pack',
      message: type.id === 'other'
        ? 'General business has no preset catalog — add products and services manually'
        : 'No catalog pack for this type yet — desk still works with manual products',
    }
  }

  let company = null
  try {
    company = await db.getCompany()
  } catch {}

  if (!force && catalogAlreadyInstalledForType(company, type.id)) {
    return {
      ok: false,
      n: 0,
      code: 'already_installed',
      requiresConfirm: true,
      message:
        'Catalog pack already installed for this business type. Pass force: true only if you intend to add another full preset set (may create duplicates).',
      packKeys: company?.catalogPackKeys || keys,
      label: company?.catalogPackLabel || keys.join(', '),
      catalogPackInstalledAt: company?.catalogPackInstalledAt || null,
      companyId: company?.id || null,
    }
  }

  let n = 0
  const labels = []
  for (const key of keys) {
    const entry = CATALOG_PACKS[key]
    if (!entry?.run) continue
    n += (await entry.run()) || 0
    labels.push(entry.label || key)
  }
  const label = labels.join(' + ') || keys.join(', ')
  const ok = n > 0
  let stamped = null
  if (ok) {
    stamped = await stampCompanyCatalogInstall({
      businessTypeId: type.id,
      packKeys: keys,
      label,
      itemCount: n,
    })
  }
  return {
    ok,
    n,
    label,
    packKeys: keys,
    forced: !!force,
    catalogPackInstalledAt: stamped?.catalogPackInstalledAt || (ok ? new Date().toISOString() : null),
    companyId: stamped?.id || company?.id || null,
  }
}

export { TYPE_PACK_MAP, CATALOG_PACKS }
