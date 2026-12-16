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
import { applyPendingPaystackReturn } from './lib/paystackApply'

import './styles.css'
import './styles.accessibility.css'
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
import './styles.verticals.css'
import './styles.modern-ux.css'
import './styles.action-system.css'
import './styles.motion.css'
import './styles.pulse.css'
import './styles.nav-comfort.css'
import './styles.glass.css'
import './styles.white-label.css'
import './styles.layout-traditional.css'
import './styles.responsive-2027.css'

try {
  loadSavedTheme?.()
} catch {}
try {
  loadSavedBusinessType?.()
} catch {}
try {
  initFont?.()
} catch {}
try {
  const wl = loadWhiteLabel?.()
  if (wl) applyWhiteLabel?.(wl)
} catch {}
try {
  applyUiLayoutOnBoot?.()
} catch {}
try {
  applyPendingPaystackReturn?.()
} catch (e) {
  console.warn('[boot] paystack return', e)
}
try {
  registerPwa?.()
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
