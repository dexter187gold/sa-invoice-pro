import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AppProvider } from './context/AppContext'
import { applyPendingPaystackReturn } from './lib/paystackApply'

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
import './styles.motion.css'
import './styles.pulse.css'
import './styles.nav-comfort.css'
import './styles.glass.css'
import './styles.white-label.css'
import './styles.layout-traditional.css'
import './styles.responsive-2027.css'

// Deep-link: Paystack return may land before React mounts
try {
  applyPendingPaystackReturn?.()
} catch (e) {
  console.warn('[boot] paystack return', e)
}

const root = document.getElementById('root')
if (root) {
  createRoot(root).render(
    <React.StrictMode>
      <BrowserRouter>
        <AppProvider>
          <App />
        </AppProvider>
      </BrowserRouter>
    </React.StrictMode>,
  )
}
