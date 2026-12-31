import test from 'node:test'
import assert from 'node:assert/strict'
import {
  COMMERCIAL_FEATURES,
  COMMERCIAL_PLAN_DEFAULTS,
  hasCommercialFeature,
  listCommercialEntitlements,
} from '../src/lib/commercialFeatures.js'

test('commercial feature catalogue has unique stable identifiers', () => {
  const ids = COMMERCIAL_FEATURES.map((feature) => feature.id)
  assert.ok(ids.length >= 17)
  assert.equal(new Set(ids).size, ids.length)
  assert.ok(ids.includes('multi_company_10'))
  assert.ok(ids.includes('custom_payment_reminders'))
})

test('enterprise receives the complete commercial feature set by default', () => {
  for (const feature of COMMERCIAL_FEATURES) {
    assert.equal(hasCommercialFeature(feature.id, 'enterprise'), true, feature.id)
  }
  assert.equal(COMMERCIAL_PLAN_DEFAULTS.enterprise.length, COMMERCIAL_FEATURES.length)
})

test('trial does not receive paid commercial add-ons by default', () => {
  assert.equal(hasCommercialFeature('unlimited_clients_invoices', 'trial'), false)
  assert.equal(hasCommercialFeature('third_party_api', 'trial'), false)
})

test('owner access bypasses plan defaults for known features only', () => {
  assert.equal(hasCommercialFeature('multi_company_10', 'trial', { isOwner: true }), true)
  assert.equal(hasCommercialFeature('unknown_feature', 'enterprise', { isOwner: true }), false)
})

test('trusted plan overrides can enable or disable a feature', () => {
  assert.equal(hasCommercialFeature('third_party_api', 'shop', {
    overrides: { shop: { third_party_api: true } },
  }), true)
  assert.equal(hasCommercialFeature('unlimited_clients_invoices', 'enterprise', {
    overrides: { enterprise: { unlimited_clients_invoices: false } },
  }), false)
})

test('entitlement listing returns every feature with a resolved boolean', () => {
  const rows = listCommercialEntitlements('multi')
  assert.equal(rows.length, COMMERCIAL_FEATURES.length)
  assert.ok(rows.every((row) => typeof row.enabled === 'boolean'))
  assert.equal(rows.find((row) => row.id === 'branded_customer_domain').enabled, true)
  assert.equal(rows.find((row) => row.id === 'multi_company_10').enabled, false)
})
