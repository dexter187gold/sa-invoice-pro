import { featurePlanGroup, normalizePlanId } from './licenseTiers.js'
import { getLicenseStatus } from './license.js'

const BASIC_PATHS = new Set([
  '/', '/dashboard', '/clients', '/invoices', '/quotes', '/tickets', '/field', '/privacy',
  '/products', '/payments', '/license', '/support', '/about', '/settings', '/content-studio',
])

/** Paths always reachable (support, privacy, activate, contribute). */
const ALWAYS_OPEN = new Set(['/license', '/settings', '/privacy', '/support', '/about', '/login', '/setup'])

/** Full commercial trial unlocks the multi-shop desk feature surface. */
const FULL_TRIAL_PATHS = new Set([
  ...BASIC_PATHS,
  '/inbox', '/wa-chase', '/documents', '/portal',
  '/expenses', '/petty-cash', '/accounting', '/reports', '/employees',
  '/payroll', '/recurring', '/bank', '/excel', '/sync', '/team',
  '/wa-templates', '/sms', '/branches', '/webhooks', '/portal-admin',
])

const PLAN_FEATURES = {
  solo: new Set([
    ...BASIC_PATHS, '/inbox', '/documents', '/portal',
  ]),
  shop: new Set([
    ...BASIC_PATHS, '/inbox', '/wa-chase', '/documents', '/portal',
    '/expenses', '/petty-cash', '/accounting', '/reports', '/employees',
    '/payroll', '/recurring', '/bank', '/excel', '/sync', '/team',
    '/wa-templates', '/sms',
  ]),
  multi: FULL_TRIAL_PATHS,
}

const OWNER_ONLY = new Set(['/owner-console', '/owner-recovery', '/dev-portal'])

export function normalizedPlan(status) {
  const raw = status?.meta?.plan || status?.meta?.planId || status?.meta?.planName || status?.meta?.tier || status?.plan || status?.planId || status?.licensePlan || ''
  return featurePlanGroup(raw) || normalizePlanId(raw) || ''
}

export function isTrialActive(status) {
  return !status?.licensed && Number(status?.trialDaysLeft || 0) > 0
}

export function canAccessPath(pathname, status, isOwner = false) {
  let path = String(pathname || '/').split('?')[0]
  if (path.startsWith('/invoices/')) path = '/invoices'
  if (path.startsWith('/tickets')) path = '/tickets'
  if (path.startsWith('/quotes/')) path = '/quotes'
  if (path.startsWith('/portal/')) path = '/portal'
  if (OWNER_ONLY.has(path)) return !!isOwner
  if (path === '/content-studio') return true
  if (ALWAYS_OPEN.has(path)) return true

  if (status?.licensed) {
    if (path === '/portal-admin') {
      const plan = normalizedPlan(status)
      return plan === 'multi' || isOwner
    }
    const plan = normalizedPlan(status)
    const allowed = PLAN_FEATURES[plan] || BASIC_PATHS
    return allowed.has(path)
  }

  // 7-day commercial trial: full multi surface
  if (isTrialActive(status)) {
    return FULL_TRIAL_PATHS.has(path)
  }

  // Trial ended: keep core desk stable (soft). Encourage donate / activate on /license.
  return BASIC_PATHS.has(path)
}

export async function readAccessStatus() {
  try { return await getLicenseStatus() }
  catch { return { licensed: false, trialDaysLeft: 0, meta: null } }
}

export function pathFeatureLabel(pathname) {
  const path = String(pathname || '/').split('?')[0]
  if (path.startsWith('/invoices')) return 'Invoices'
  if (path.startsWith('/tickets') || path === '/field') return 'Job cards'
  if (path.startsWith('/quotes')) return 'Quotes'
  if (path.startsWith('/clients')) return 'Clients'
  if (path.startsWith('/reports') || path.startsWith('/accounting')) return 'Reports / books'
  return 'This feature'
}
