import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import App from './App'
import { initFont } from './lib/fonts'
import { loadSavedTheme } from './lib/themes'
import { registerPwa } from './lib/registerPwa'
import { loadSavedBusinessType } from './lib/businessTypes'
import { applyWhiteLabel, loadWhiteLabel } from './lib/whiteLabel'
import { applyUiLayoutOnBoot } from './lib/uiLayout'
import { applyScreenProfileOnBoot } from './lib/screenProfile'
import { applyPaystackReturnFromUrl, flushPendingPaystackRefs } from './lib/paystackApply'

try {
  const prefs = JSON.parse(localStorage.getItem('sa_nav_prefs') || '{}')
  const layout = prefs.layout || 'bottom'
  if (layout !== 'side') document.documentElement.classList.add('nav-bottom')
} catch {
  document.documentElement.classList.add('nav-bottom')
}

import './styles.css'
import './styles.auth.css'
import './styles.auth-recovery.css'
import './styles.ux.css'
import './styles.form-scroll.css'
import './styles.mobile-setup-fix.css'
import './styles.tickets.css'
import './styles.table.css'
import './styles.invoice.css'
import './styles.modern.css'
import './styles.brain.css'
import './styles.sniper.css'
import './styles.theme-modes.css'
import './styles.business-types.css'
import './styles.modern-ux.css'
import './styles.action-system.css'
import './styles.pulse.css'
import './styles.nav-comfort.css'
import './styles.glass.css'
import './styles.white-label.css'
import './styles.layout-traditional.css'
import './styles.responsive-2027.css'

try { loadSavedTheme() } catch {}
try { loadSavedBusinessType() } catch {}
try { registerPwa() } catch {}
try { applyWhiteLabel(loadWhiteLabel()) } catch {}
try { initFont() } catch {}
try { applyUiLayoutOnBoot() } catch {}
try { applyScreenProfileOnBoot() } catch {}
try {
  ;(async () => {
    try {
      const r = await applyPaystackReturnFromUrl()
      const flushed = await flushPendingPaystackRefs()
      const path = r?.deepLink || flushed?.deepLink
      if (path && typeof location !== 'undefined') {
        const here = location.pathname || ''
        if (!here.startsWith('/invoices/')) {
          location.assign(path)
        }
      }
    } catch (e) {
      console.warn('[paystack] return apply', e)
    }
  })()
} catch {}

try {
  document.documentElement.style.visibility = 'visible'
  if (document.body) {
    document.body.style.visibility = 'visible'
    document.body.style.opacity = '1'
  }
} catch {}

const root = createRoot(document.getElementById('root'))
root.render(
  <React.StrictMode>
    <BrowserRouter>
      <AppProvider>
        <App />
      </AppProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
