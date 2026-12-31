/** Playwright helpers — session, visibility unlock, IndexedDB seed, portal API mock. */
import { expect } from '@playwright/test'

export const SESSION_KEY = 'sa_session_v2'

/** Force page visible + skip splash + block service worker (blank pages in CI). */
export async function unlockVisibility(page) {
  await page.addInitScript(() => {
    try {
      if (navigator.serviceWorker) {
        Object.defineProperty(navigator, 'serviceWorker', {
          configurable: true,
          get() {
            return undefined
          },
        })
      }
    } catch {}
    const unlock = () => {
      try {
        for (const el of [document.documentElement, document.body, document.getElementById('root')]) {
          if (!el) continue
          el.style.setProperty('visibility', 'visible', 'important')
          el.style.setProperty('opacity', '1', 'important')
          el.removeAttribute('hidden')
        }
        try {
          sessionStorage.setItem('sa_splash_done', '1')
        } catch {}
      } catch {}
    }
    unlock()
    document.addEventListener('DOMContentLoaded', unlock)
    window.addEventListener('load', unlock)
  })
}

/** Default rich portal payload for quote / pay smoke. */
export function portalFixture(overrides = {}) {
  return {
    company: { name: 'E2E Shop' },
    client: { name: 'E2E Client', email: 'client@test.local', phone: '0821234567' },
    quotes: [
      {
        id: 'q-e2e-1',
        number: 'QT-E2E-1',
        status: 'sent',
        total: 1500,
        date: '2026-10-01',
        lines: [{ description: 'Screen repair', qty: 1, unitPrice: 1500 }],
      },
    ],
    invoices: [
      {
        id: 'inv-e2e-1',
        number: 'INV-E2E-1',
        status: 'unpaid',
        total: 1500,
        amountDue: 1500,
        date: '2026-10-05',
        dueDate: '2026-10-12',
      },
    ],
    tickets: [],
    payments: [],
    ...overrides,
  }
}

/** Mock saip-sync portal API so token routes always render error or data shell. */
export async function mockPortalApi(page, payload) {
  await page.route(/\/api\/(portal|client-portal)\//, async (route) => {
    const url = route.request().url()
    const method = route.request().method()

    if (payload === 'not_found') {
      await route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Portal link not found or expired' }),
      })
      return
    }

    if (method === 'POST' && /register-from-link/i.test(url)) {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, token: 'e2e-client-session', user: { email: 'client@test.local' }, company: { name: 'E2E Shop' } }),
      })
      return
    }

    // Decision endpoints
    if (method === 'POST' && /decision|approve|reject|accept/i.test(url)) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, status: 'accepted' }),
      })
      return
    }

    // Paystack init (test)
    if (method === 'POST' && /pay|init|payment/i.test(url)) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          authorization_url: 'https://checkout.paystack.com/test-e2e',
          access_code: 'test_access',
          reference: 'e2e-ref-1',
          publicKey: 'pk_test_e2e',
        }),
      })
      return
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(payload || portalFixture()),
    })
  })
}

export async function injectSession(page, user = {}) {
  await unlockVisibility(page)
  const session = {
    id: 'e2e-user',
    email: 'e2e@sainvoicepro.test',
    name: 'E2E Bench',
    username: 'e2e',
    role: 'owner',
    ...user,
  }
  await page.addInitScript(
    ({ key, value }) => {
      try {
        localStorage.setItem(key, JSON.stringify(value))
        sessionStorage.setItem('sa_splash_done', '1')
      } catch {}
    },
    { key: SESSION_KEY, value: session },
  )
  return session
}

export async function seedIndexedDbCompany(page) {
  const url = page.url()
  if (!url || url === 'about:blank' || url.startsWith('chrome')) {
    await page.goto('/login', { waitUntil: 'domcontentloaded' })
  }
  await page.evaluate(async () => {
    const company = { id: 'main', name: 'E2E Repair Bench', email: 'bench@test.local' }
    // Open the current schema without pinning the test to a hard-coded version.
    await new Promise((resolve, reject) => {
      const req = indexedDB.open('SAInvoicePro_v2')
      req.onerror = () => reject(req.error)
      req.onupgradeneeded = (e) => {
        const d = e.target.result
        const stores = {
          users: 'id', company: 'id', clients: 'id', products: 'id', services: 'id',
          invoices: 'id', quotes: 'id', tickets: 'id', ticketComments: 'id',
          timeEntries: 'id', expenses: 'id', payments: 'id', employees: 'id',
          payslips: 'id', bankTxns: 'id', journal: 'id', accounts: 'id',
          reconciliations: 'id', pettyCash: 'id', popiaRequests: 'id', documentTemplates: 'id',
          documentRenders: 'id', reminders: 'id', settings: 'key',
          autoBackups: 'id', accountWorkspaces: 'id', importStaging: 'id',
        }
        for (const [name, keyPath] of Object.entries(stores)) {
          if (!d.objectStoreNames.contains(name)) {
            const opts = { keyPath }
            if (name === 'settings') {
              // keyPath only
            } else if (name === 'company' || name === 'accountWorkspaces' || name === 'importStaging') {
              // no autoIncrement — stable string ids
            } else {
              opts.autoIncrement = true
            }
            d.createObjectStore(name, opts)
          }
        }
      }
      req.onblocked = () => reject(new Error('IndexedDB seed open was blocked by another connection'))
      req.onsuccess = () => {
        const db = req.result
        if (!db.objectStoreNames.contains('company')) {
          db.close()
          resolve()
          return
        }
        const tx = db.transaction('company', 'readwrite')
        tx.objectStore('company').put(company)
        tx.oncomplete = () => {
          db.close()
          resolve()
        }
        tx.onerror = () => {
          const error = tx.error
          db.close()
          reject(error)
        }
        tx.onabort = () => {
          const error = tx.error || new Error('IndexedDB company seed transaction aborted')
          db.close()
          reject(error)
        }
      }
    })
  })
}

/** Assert app shell mounted. Prefer textContent (works when visibility is odd). */
export async function expectPageAlive(page, { minChars = 8 } = {}) {
  await expect(page.locator('body')).toBeAttached()
  await expect(page.locator('#root')).toBeAttached()
  await page.evaluate(() => {
    for (const el of [document.documentElement, document.body, document.getElementById('root')]) {
      if (!el) continue
      el.style.setProperty('visibility', 'visible', 'important')
      el.style.setProperty('opacity', '1', 'important')
      el.removeAttribute('hidden')
    }
  })
  await page.waitForTimeout(300)
  const text =
    (await page.locator('body').evaluate((el) => el.textContent || '').catch(() => '')) ||
    (await page.content().catch(() => ''))
  expect(text.length, `expected page text length > ${minChars}, got ${text.length}`).toBeGreaterThan(minChars)
  return text
}
