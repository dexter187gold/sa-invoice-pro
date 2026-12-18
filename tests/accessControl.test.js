import test from 'node:test'
import assert from 'node:assert/strict'
import { canAccessPath } from '../src/lib/accessControl.js'

const trial = { licensed: false, trialDaysLeft: 7 }
const expiredTrial = { licensed: false, trialDaysLeft: 0 }
const solo = { licensed: true, meta: { plan: 'solo' } }
const shop = { licensed: true, meta: { plan: 'shop' } }

test('active commercial trial permits the full multi-shop workflow surface', () => {
  for (const path of [
    '/', '/dashboard', '/clients', '/invoices', '/invoices/new', '/invoices/123',
    '/quotes', '/settings', '/license', '/tickets', '/products', '/payments',
    '/support', '/about', '/inbox', '/documents', '/wa-chase', '/wa-templates',
    '/expenses', '/accounting', '/payroll', '/bank', '/portal', '/branches',
  ]) {
    assert.equal(canAccessPath(path, trial), true, path)
  }
})

test('expired trial retains the core desk and account controls but blocks trial-only modules', () => {
  for (const path of ['/settings', '/license', '/privacy', '/support', '/clients', '/invoices', '/quotes', '/tickets', '/products', '/payments']) {
    assert.equal(canAccessPath(path, expiredTrial), true, path)
  }
  for (const path of ['/inbox', '/documents', '/wa-chase', '/wa-templates', '/expenses', '/accounting', '/payroll', '/bank', '/branches']) {
    assert.equal(canAccessPath(path, expiredTrial), false, path)
  }
})

test('Solo excludes WhatsApp automation and templates', () => {
  assert.equal(canAccessPath('/wa-chase', solo), false)
  assert.equal(canAccessPath('/wa-templates', solo), false)
  assert.equal(canAccessPath('/clients', solo), true)
  assert.equal(canAccessPath('/invoices', solo), true)
  assert.equal(canAccessPath('/quotes', solo), true)
})

test('Shop retains WhatsApp features', () => {
  assert.equal(canAccessPath('/wa-chase', shop), true)
  assert.equal(canAccessPath('/wa-templates', shop), true)
})
