# Commercial feature programme

**Owner policy:** the verified SA Invoice Pro product owner can access every known commercial feature and controls which customer subscription plans receive each feature.

This document tracks the requested commercial feature programme. The feature catalogue is the shared identifier contract; it is not a claim that every workflow is already implemented.

## Feature catalogue

| Feature ID | Capability | Required implementation |
|---|---|---|
| `unlimited_clients_invoices` | Unlimited clients and invoices | Remove product caps and validate server-side where cloud limits exist |
| `remove_vendor_branding` | Remove third-party branding | Invoice/PDF/email/portal white-label rendering |
| `gmail_outlook_sending` | Gmail and Outlook sending | OAuth consent, token storage, refresh, delivery and revocation |
| `branded_customer_domain` | Branded portal URL | Domain ownership verification, DNS, HTTPS and tenant routing |
| `professional_invoice_templates` | 11 professional templates | Template library and PDF/print regression tests |
| `invoice_design_customisation` | Custom invoice design | Persisted design settings and cross-platform rendering |
| `recurring_auto_billing` | Recurring invoices and auto-billing | Scheduler, idempotency, billing authorisation and failure handling |
| `third_party_api` | Third-party API integration | Authenticated API, scoped keys, rate limits and audit events |
| `password_protected_portal` | Password-protected client portal | Secure customer authentication and recovery |
| `automatic_invoice_reminders` | Automatic invoice reminders | Scheduled jobs, consent/preferences and delivery history |
| `invoice_pdf_email_attachment` | Automatic PDF attachments | Generate and attach the exact invoice revision |
| `client_invoice_signatures` | Client e-signatures | Signer identity, document hash/version, timestamp and audit evidence |
| `terms_acceptance` | Approve Terms checkbox | Versioned terms and immutable acceptance evidence |
| `advanced_business_reports` | Invoice, expense, P&L and more | Reconciled report definitions and export validation |
| `bulk_document_email` | Bulk invoices, quotes and credits | Batch controls, throttling, partial-failure and retry reporting |
| `multi_company_10` | Up to 10 linked companies | Tenant isolation, membership, switching and owner recovery |
| `custom_payment_reminders` | Custom payment reminder emails | Editable templates, schedules and delivery audit |

## Entitlement contract

- `src/lib/commercialFeatures.js` defines stable feature IDs, display metadata, suggested plan defaults and pure entitlement resolution.
- Verified product-owner access bypasses plan defaults for known feature IDs.
- Per-plan overrides are accepted only as trusted input from the licensing service.
- Do not store authoritative customer plan overrides in browser localStorage or trust client-side checks for protected server operations.
- Unknown feature IDs fail closed.
- Suggested defaults are a starting matrix, not a commercial pricing commitment. The owner can change them through the future owner plan editor.

## Delivery sequence

1. **Entitlement foundation:** stable catalogue, plan defaults, tests, then secure owner plan editor and licensing-service persistence.
2. **Invoice value:** unlimited limits, third-party branding removal, 11 templates, custom design and PDF attachments.
3. **Email and collection:** Gmail/Outlook OAuth, recurring billing, automatic/custom reminders and bulk sending.
4. **Portal evidence:** password protection, terms acceptance and e-signatures.
5. **Scale and insight:** reports, API access, branded domains and 10-company tenancy.

## Scope and release safeguards

- The first catalogue commit is frontend/domain logic and unit tests only. It does not change database schema, API contracts, licensing server behaviour, OAuth, payment processing or production data.
- Backend work is required before plan overrides can become authoritative across devices or enforce protected operations.
- Each feature must be integrated and tested in its real workflow before it is advertised as available.
- Keep production deployment separate from preview/PR builds. A passing build or preview is not a production release.
- Coordinate backend changes with Grok using the exact feature IDs above; do not independently invent parallel entitlement names or schemas.
