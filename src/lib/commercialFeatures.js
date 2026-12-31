/**
 * Commercial feature entitlement catalogue.
 *
 * This is the shared product contract for owner plan configuration and
 * subscription checks. It deliberately does not persist overrides in browser
 * storage: customer entitlements must come from the trusted licence service.
 */
import { normalizePlanId } from './licenseTiers.js'

export const COMMERCIAL_FEATURES = Object.freeze([
  { id: 'unlimited_clients_invoices', group: 'invoicing', label: 'Unlimited clients and invoices', description: 'Remove product-level client and invoice caps.' },
  { id: 'remove_vendor_branding', group: 'branding', label: 'Remove third-party branding', description: 'Keep customer-facing invoices and portals branded as SA Invoice Pro or the customer company.' },
  { id: 'gmail_outlook_sending', group: 'email', label: 'Gmail and Outlook email sending', description: 'Connect an authorised mailbox to send invoices and customer documents.' },
  { id: 'branded_customer_domain', group: 'branding', label: 'Branded customer portal URL', description: 'Use a verified customer-owned subdomain with HTTPS.' },
  { id: 'professional_invoice_templates', group: 'invoicing', label: 'Professional invoice templates', description: 'Access the curated set of 11 invoice templates.' },
  { id: 'invoice_design_customisation', group: 'invoicing', label: 'Custom invoice designs', description: 'Customise layout, colours, typography and company branding.' },
  { id: 'recurring_auto_billing', group: 'billing', label: 'Recurring invoices and auto-billing', description: 'Schedule recurring invoices and supported automatic collection workflows.' },
  { id: 'third_party_api', group: 'integrations', label: 'Third-party API integrations', description: 'Use authenticated API credentials and documented integration endpoints.' },
  { id: 'password_protected_portal', group: 'portal', label: 'Password-protected client portal', description: 'Require customer authentication for portal access.' },
  { id: 'automatic_invoice_reminders', group: 'email', label: 'Automatic invoice reminders', description: 'Schedule reminders for outstanding invoices.' },
  { id: 'invoice_pdf_email_attachment', group: 'email', label: 'Automatic PDF email attachments', description: 'Attach the matching invoice PDF to invoice emails.' },
  { id: 'client_invoice_signatures', group: 'portal', label: 'Client e-signatures on invoices', description: 'Capture and display client signature evidence on invoice records and PDFs.' },
  { id: 'terms_acceptance', group: 'portal', label: 'Approve Terms checkbox', description: 'Record explicit acceptance against the applicable terms version.' },
  { id: 'advanced_business_reports', group: 'reporting', label: 'Advanced business reports', description: 'Invoice, expense, profit-and-loss and related reports.' },
  { id: 'bulk_document_email', group: 'email', label: 'Bulk email invoices, quotes and credits', description: 'Send selected documents in controlled batches with delivery tracking.' },
  { id: 'multi_company_10', group: 'multi_company', label: 'Up to 10 linked companies', description: 'Switch between up to ten isolated company workspaces under one login.' },
  { id: 'custom_payment_reminders', group: 'email', label: 'Custom payment reminder emails', description: 'Configure branded reminder wording, timing and escalation rules.' },
])

const PLAN_DEFAULTS = Object.freeze({
  trial: [],
  solo: [
    'unlimited_clients_invoices',
    'remove_vendor_branding',
    'professional_invoice_templates',
    'invoice_pdf_email_attachment',
  ],
  shop: [
    'unlimited_clients_invoices',
    'remove_vendor_branding',
    'gmail_outlook_sending',
    'professional_invoice_templates',
    'invoice_design_customisation',
    'recurring_auto_billing',
    'password_protected_portal',
    'automatic_invoice_reminders',
    'invoice_pdf_email_attachment',
    'client_invoice_signatures',
    'terms_acceptance',
    'advanced_business_reports',
    'bulk_document_email',
    'custom_payment_reminders',
  ],
  multi: [
    'unlimited_clients_invoices',
    'remove_vendor_branding',
    'gmail_outlook_sending',
    'branded_customer_domain',
    'professional_invoice_templates',
    'invoice_design_customisation',
    'recurring_auto_billing',
    'third_party_api',
    'password_protected_portal',
    'automatic_invoice_reminders',
    'invoice_pdf_email_attachment',
    'client_invoice_signatures',
    'terms_acceptance',
    'advanced_business_reports',
    'bulk_document_email',
    'custom_payment_reminders',
  ],
  lifetime: [
    'unlimited_clients_invoices',
    'remove_vendor_branding',
    'professional_invoice_templates',
    'invoice_pdf_email_attachment',
  ],
  enterprise: COMMERCIAL_FEATURES.map((feature) => feature.id),
})

export const COMMERCIAL_PLAN_DEFAULTS = PLAN_DEFAULTS

/**
 * Resolve an entitlement using trusted plan data and optional server-provided
 * per-plan overrides. Owner access is for the verified product owner only.
 */
export function hasCommercialFeature(featureId, planId, options = {}) {
  const { isOwner = false, overrides = null } = options
  if (!COMMERCIAL_FEATURES.some((feature) => feature.id === featureId)) return false
  if (isOwner) return true

  const plan = normalizePlanId(planId)
  const planOverrides = overrides && typeof overrides === 'object' ? overrides[plan] : null
  if (planOverrides && Object.prototype.hasOwnProperty.call(planOverrides, featureId)) {
    return planOverrides[featureId] === true
  }
  return (PLAN_DEFAULTS[plan] || []).includes(featureId)
}

export function listCommercialEntitlements(planId, options = {}) {
  return COMMERCIAL_FEATURES.map((feature) => ({
    ...feature,
    enabled: hasCommercialFeature(feature.id, planId, options),
  }))
}
