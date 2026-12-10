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

initFont()
loadSavedTheme()
loadSavedBusinessType()
applyWhiteLabel(loadWhiteLabel())
applyUiLayoutOnBoot()
registerPwa()

try {
  applyPaystackReturnFromUrl()
  flushPendingPaystackRefs()
} catch (e) {
  console.warn('[paystack] boot apply', e)
}

const root = document.getElementById('root')
createRoot(root).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppProvider>
        <App />
      </AppProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
