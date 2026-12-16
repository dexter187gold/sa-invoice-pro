import { getVerticalPack } from '../verticals/packs.js'
/** Module-specific onboarding steps for completed SME verticals */
import { getBusinessType } from './businessTypes.js'
import { CATALOG_PACKS } from './installCatalogPacks.js'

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

export function moduleSetupForType(businessTypeId) {
  const type = getBusinessType(businessTypeId)
  const id = type.id === 'beauty' ? 'health_beauty' : type.id
  const legacy = MODULE_SETUP[id] || MODULE_SETUP[type.id] || null
  const pack = getVerticalPack(type.id)
  return {
    packKey: legacy?.packKey || (type.id === 'beauty' ? 'health_beauty' : type.id),
    title: pack.setupTitle || legacy?.title || type.label,
    intro: pack.setupIntro || legacy?.intro || type.desc,
    checklist: pack.checklist || legacy?.checklist || [],
    defaults: legacy?.defaults || { suggestVat: true },
    routes: pack.primaryRoutes || legacy?.routes || [],
    verticalId: pack.id,
  }
}

export async function installModulePack(businessTypeId) {
  const setup = moduleSetupForType(businessTypeId)
  if (!setup?.packKey || !CATALOG_PACKS[setup.packKey]) {
    return { ok: false, n: 0, message: 'No catalog pack for this type yet — desk still works with manual products' }
  }
  const n = await CATALOG_PACKS[setup.packKey].run()
  return { ok: true, n, label: CATALOG_PACKS[setup.packKey].label }
}
