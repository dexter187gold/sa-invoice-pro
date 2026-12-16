import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'
import * as db from '../lib/db'
import { STORES } from '../lib/db'
import { getSession, setSession } from '../lib/storage'
import { hashPassword, verifyPassword } from '../lib/hash'
import { VAT_RATE_DEFAULT } from '../config'
import { normalizeVatEnabled, normalizeVatRate } from '../lib/vatPreferences'
import { Sync } from '../lib/sync'
import { canUseCloudSync } from '../lib/soloMode'
import { ensureWorkspaceSynced, flushPushQueue, describeEnsureResult } from '../lib/workspaceSync'
import { cloudLogin, cloudRegister } from '../lib/cloudAuth'
import { isolateLicenseForAccount } from '../lib/licenseIsolation'
import { assertAndRegisterDevice } from '../lib/deviceLimits'
import { verifyBiometric } from '../lib/deviceAccess'

const AppCtx = createContext(null)
const FIVE_MIN_MS = 5 * 60 * 1000
const AUTO_LOCK_OPTIONS = [5, 15, 30]
function getAutoLockMs(user) {
  try {
    const identity = encodeURIComponent(String(user?.id || user?.email || user?.username || 'local').trim().toLowerCase())
    const prefs = JSON.parse(localStorage.getItem('sa_profile_prefs_v1:' + identity) || '{}')
    const n = Number(prefs.autoLockMinutes || 5)
    return AUTO_LOCK_OPTIONS.includes(n) ? n * 60000 : 300000
  } catch { return 300000 }
}
const syncActivity = (state) => { try { document.documentElement.dataset.saipSyncState = state; window.dispatchEvent(new CustomEvent('saip-sync-state', { detail: state })) } catch {} }

export function AppProvider({ children }) {
  const [ready, setReady] = useState(false)
  const [locked, setLocked] = useState(() => { try { return localStorage.getItem('sa_workspace_locked') === '1' } catch { return false } })
  const [user, setUser] = useState(null)
  const [company, setCompany] = useState(null)
  const [clients, setClients] = useState([])
  const [invoices, setInvoices] = useState([])
  const [quotes, setQuotes] = useState([])
  const [tickets, setTickets] = useState([])
  const [products, setProducts] = useState([])
  const [services, setServices] = useState([])
  const [expenses, setExpenses] = useState([])
  const [payments, setPayments] = useState([])
  const [employees, setEmployees] = useState([])
  const [payslips, setPayslips] = useState([])
  const [bankTxns, setBankTxns] = useState([])
  const [journal, setJournal] = useState([])
  const [accounts, setAccounts] = useState([])
  const [timeEntries, setTimeEntries] = useState([])
  const [toasts, setToasts] = useState([])
  const [theme, setTheme] = useState(() => localStorage.getItem('sa_theme') || 'light')
  const [density, setDensity] = useState(() => localStorage.getItem('sa_density') || 'comfortable')
  const [vatEnabled, setVatEnabled] = useState(false)
  const [vatRate, setVatRate] = useState(VAT_RATE_DEFAULT)
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true)
  const skipAutoPush = useRef(true)
  const lastFailToast = useRef(0)

  const dismissToast = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const toast = useCallback((message, type = 'info', opts = {}) => {
    const id = crypto.randomUUID()
    const entry = {
      id,
      message,
      type,
      actionLabel: opts.actionLabel || opts.onActionLabel || null,
      onAction: typeof opts.onAction === 'function' ? opts.onAction : null,
    }
    setToasts((t) => [...t, entry])
    const ttl = opts.ttlMs || (entry.onAction ? 30000 : 4500)
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), ttl)
  }, [])

  const refresh = useCallback(async ({ skipSync = false } = {}) => {
    const c = await db.getCompany()
    setCompany(c)
    const snap = { company: c, clients: [], invoices: [], quotes: [], tickets: [], payments: [], products: [], services: [], expenses: [] }
    const pairs = [
      [STORES.clients, setClients, 'clients'], [STORES.invoices, setInvoices, 'invoices'],
      [STORES.quotes, setQuotes, 'quotes'], [STORES.tickets, setTickets, 'tickets'],
      [STORES.products, setProducts, 'products'], [STORES.services, setServices, 'services'],
      [STORES.expenses, setExpenses, 'expenses'], [STORES.payments, setPayments, 'payments'],
      [STORES.employees, setEmployees, null], [STORES.payslips, setPayslips, null],
      [STORES.bankTxns, setBankTxns, null], [STORES.journal, setJournal, null],
      [STORES.accounts, setAccounts, null], [STORES.timeEntries, setTimeEntries, null],
    ]
    for (const [store, setter, key] of pairs) {
      const rows = (await db.getAll(store)) || []
      setter(rows)
      if (key) snap[key] = rows
    }
    const storedVatEnabled = await db.getSetting('vatEnabled', false)
    const storedVatRate = await db.getSetting('vatRate', VAT_RATE_DEFAULT)
    const normalizedVatEnabled = normalizeVatEnabled(storedVatEnabled, false)
    const normalizedVatRate = normalizeVatRate(storedVatRate, VAT_RATE_DEFAULT)
    setVatEnabled(normalizedVatEnabled)
    setVatRate(normalizedVatRate)
    snap.settings = { vatEnabled: normalizedVatEnabled, vatRate: normalizedVatRate }
    if (skipAutoPush.current) skipAutoPush.current = false
    else if (!skipSync && canUseCloudSync() && Sync.isLoggedIn()) Sync.scheduleAutoPush(snap, 2500)
  }, [])

  useEffect(() => {
    const on = () => {
      setOnline(true)
      if (canUseCloudSync() && Sync.isLoggedIn()) {
        syncActivity('syncing')
        flushPushQueue()
          .then(() => { syncActivity('busy'); return ensureWorkspaceSynced() })
          .then((r) => syncActivity(r?.ok ? 'synced' : 'error'))
          .catch(() => syncActivity('error'))
      }
    }
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [toast])

  useEffect(() => {
    ;(async () => {
      try {
        setUser(getSession())
        await refresh()
        if (!(await db.getSetting('trialStartedAt', null))) await db.setSetting('trialStartedAt', new Date().toISOString())
        if (canUseCloudSync() && Sync.isLoggedIn()) {
          try {
            syncActivity('syncing')
            const result = await ensureWorkspaceSynced()
            if (result?.ok) await Sync.refreshClientPortalSnapshots().catch(() => {})
            syncActivity('busy')
            skipAutoPush.current = true
            await refresh()
            skipAutoPush.current = false
            syncActivity(result?.ok ? 'synced' : 'error')
            if (!result?.ok && result?.reason) console.warn('[boot-sync]', result.reason)
          } catch (e) { syncActivity('error'); console.warn('[boot]', e.message || e) }
          setTimeout(() => { flushPushQueue().catch(() => {}); ensureWorkspaceSynced().catch(() => {}) }, 8000)
        }
      } catch (e) {
        toast('Storage error: ' + (e.message || e), 'error')
      } finally {
        setReady(true)
      }
    })()
  }, [refresh, toast])

  useEffect(() => {
    if (!ready) return
    const tick = () => {
      if (!canUseCloudSync() || !Sync.isLoggedIn() || !navigator.onLine) return
      syncActivity('syncing')
      flushPushQueue()
        .then(() => { syncActivity('busy'); return ensureWorkspaceSynced() })
        .then(async (r) => {
          if (r?.ok) await Sync.refreshClientPortalSnapshots().catch(() => {})
          syncActivity(r?.ok ? 'synced' : 'error')
          if (r?.ok && r.action && !['both_empty', 'none', 'queued'].includes(r.action)) {
            console.log('[5min-sync]', r.action)
          } else if (r && !r.ok) {
            const now = Date.now()
            if (now - lastFailToast.current > 30 * 60 * 1000) {
              lastFailToast.current = now
              console.warn('[5min-sync] cloud sync paused; retrying automatically', r.reason || 'Sync did not complete')
            }
          }
        })
        .catch((e) => { syncActivity('error'); console.warn('[5min-sync]', e.message || e) })
    }
    const id = setInterval(tick, FIVE_MIN_MS)
    return () => clearInterval(id)
  }, [ready, toast])

  useEffect(() => {
    if (!ready || !user || locked) return
    let timer
    let expired = false
    let lastActivityAt = Date.now()
    const lockForInactivity = () => {
      if (expired) return
      expired = true
      try { localStorage.setItem('sa_workspace_locked', '1') } catch {}
      setLocked(true)
      toast('Workspace locked after inactivity. Unlock to continue; your account and licence remain signed in.', 'info')
    }
    const resetTimer = () => {
      if (expired) return
      lastActivityAt = Date.now()
      clearTimeout(timer)
      timer = setTimeout(signOutForInactivity, getAutoLockMs(user))
    }
    const activityEvents = ['pointerdown', 'keydown', 'touchstart', 'scroll', 'click']
    activityEvents.forEach((eventName) => window.addEventListener(eventName, resetTimer, { passive: true }))
    window.addEventListener('sa-auto-lock-updated', resetTimer)
    const onVisibility = () => {
      if (document.visibilityState !== 'visible' || expired) return
      if (Date.now() - lastActivityAt  >= getAutoLockMs(user)) lockForInactivity()
      else resetTimer()
    }
    document.addEventListener('visibilitychange', onVisibility)
    resetTimer()
    return () => {
      clearTimeout(timer)
      activityEvents.forEach((eventName) => window.removeEventListener(eventName, resetTimer))
      window.removeEventListener('sa-auto-lock-updated', resetTimer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [ready, user?.id, user?.email, locked, toast])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('sa_theme', theme)
  }, [theme])

  useEffect(() => {
    localStorage.setItem('sa_density', density)
    document.documentElement.dataset.density = density
  }, [density])

  const login = async (username, password) => {
    const result = await cloudLogin(username, password, {
      online, toast, setSession, setUser, refresh, skipAutoPush,
    })
    const email = result?.user?.email || username
    try {
      await isolateLicenseForAccount(email)
    } catch (e) {
      console.warn('[login] license isolate', e?.message || e)
    }
    try {
      await assertAndRegisterDevice({ accountEmail: email })
    } catch (e) {
      if (e?.code === 'device_limit') {
        try { Sync.logout() } catch {}
        setSession(null)
        setUser(null)
        throw e
      }
      console.warn('[login] device register', e?.message || e)
    }
    return result
  }

  const register = async (form) => {
    const result = await cloudRegister(form, { online, toast, setSession, setUser, refresh })
    const email = result?.user?.email || form?.email
    try {
      await isolateLicenseForAccount(email)
    } catch (e) {
      console.warn('[register] license isolate', e?.message || e)
    }
    return result
  }

  const resetPassword = async ({ usernameOrEmail, emailConfirm, newPassword, recoveryCode }) => {
    const emailNeedle = String(emailConfirm || usernameOrEmail || '').trim().toLowerCase()
    if (!newPassword || newPassword.length < 6) throw new Error('New password must be at least 6 characters')

    if (recoveryCode) {
      if (!emailNeedle) throw new Error('Enter the account email')
      if (!canUseCloudSync()) throw new Error('Cloud sync is off — turn Solo mode off in Settings')
      const data = await Sync.resetPasswordWithCode(emailNeedle, recoveryCode, newPassword)
      try {
        const users = (await db.getAll(STORES.users)) || []
        let u = users.find((x) => String(x.email || '').trim().toLowerCase() === emailNeedle)
        const hashed = await hashPassword(newPassword)
        if (u) {
          await db.put(STORES.users, { ...u, password: hashed, email: emailNeedle })
        } else {
          await db.put(STORES.users, {
            id: data.user?.id || crypto.randomUUID?.() || 'u_' + Date.now(),
            username: emailNeedle.split('@')[0],
            email: emailNeedle,
            name: data.user?.name || emailNeedle.split('@')[0],
            password: hashed,
          })
        }
        if (data.token) {
          setSession({ email: emailNeedle, name: data.user?.name })
          setUser({ email: emailNeedle, name: data.user?.name })
          try { await isolateLicenseForAccount(emailNeedle) } catch {}
        }
      } catch (e) {
        console.warn('[resetPassword] local mirror', e.message || e)
      }
      return { cloud: true, token: !!data.token, user: data.user }
    }

    const users = (await db.getAll(STORES.users)) || []
    const needle = String(usernameOrEmail || '').trim().toLowerCase()
    if (!needle) throw new Error('Enter your username or email')
    if (!emailNeedle) throw new Error('Confirm the account email')
    const u = users.find((x) => {
      const un = String(x.username || '').trim().toLowerCase()
      const em = String(x.email || '').trim().toLowerCase()
      return un === needle || em === needle
    })
    if (!u) throw new Error('No account found with that username or email on this device. Use recovery code for cloud reset.')
    if (String(u.email || '').trim().toLowerCase() !== emailNeedle) throw new Error('Email does not match this account')
    await db.put(STORES.users, { ...u, password: await hashPassword(newPassword) })
    return { cloud: false }
  }

  const clearWorkspaceLock = () => {
    try { localStorage.removeItem('sa_workspace_locked') } catch {}
    setLocked(false)
  }

  const unlock = async (password) => {
    if (!String(password || '')) throw new Error('Enter your account password to unlock')
    const users = (await db.getAll(STORES.users)) || []
    const email = String(user?.email || '').trim().toLowerCase()
    const username = String(user?.username || '').trim().toLowerCase()
    const localUser = users.find((row) =>
      (user?.id && String(row.id) === String(user.id)) ||
      (email && String(row.email || '').trim().toLowerCase() === email) ||
      (username && String(row.username || '').trim().toLowerCase() === username)
    )
    if (!localUser?.password) throw new Error('No local password is available for this profile. Use device biometrics if enabled, or sign out and sign in again.')
    if (!(await verifyPassword(password, localUser.password))) throw new Error('Incorrect password')
    clearWorkspaceLock()
    return true
  }

  const unlockWithBiometric = async () => {
    await verifyBiometric(user?.email || user?.name || 'SA Invoice Pro user')
    clearWorkspaceLock()
    return true
  }

  const lock = () => {
    try { localStorage.setItem('sa_workspace_locked', '1') } catch {}
    setLocked(true)
  }

  const logout = () => { try { Sync.logout() } catch {}; try { localStorage.removeItem('sa_workspace_locked') } catch {}; setLocked(false); setSession(null); setUser(null) }

  const syncNow = async () => {
    if (!canUseCloudSync()) throw new Error('Solo offline mode is on — turn it off in Settings')
    if (!Sync.isLoggedIn()) throw new Error('Sign in with your cloud email first (Login screen)')
    await flushPushQueue().catch(() => {})
    const ensure = await ensureWorkspaceSynced({ forcePush: true })
    skipAutoPush.current = true
    await refresh()
    skipAutoPush.current = false
    return { ok: ensure.ok, message: describeEnsureResult(ensure), action: ensure.action }
  }

  const value = {
    ready, user, locked, unlock, unlockWithBiometric, company, clients, invoices, quotes, tickets, products, services,
    expenses, payments, employees, payslips, bankTxns, journal, accounts, timeEntries,
    toasts, toast, dismissToast, theme, setTheme, density, setDensity,
    vatEnabled, vatRate, setVatEnabled, setVatRate,
    online, refresh, login, register, resetPassword, lock, logout, setCompany, syncNow,
  }

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}

export function useApp() {
  const ctx = useContext(AppCtx)
  if (!ctx) throw new Error('useApp outside provider')
  return ctx
}
