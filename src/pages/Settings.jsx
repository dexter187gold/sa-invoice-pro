import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import * as db from '../lib/db'
import { APP_VERSION, SA_CONFIG } from '../config'
import { downloadBackupStreaming } from '../lib/db'
import { importBackupFromFile } from '../lib/backupImport'
import { PageFade, ConfirmDialog, LoadingButton } from '../components/ui'
import CloudSettings from '../components/CloudSettings'
import DeviceAccessPanel from '../components/DeviceAccessPanel'
import DeviceSeatsPanel from '../components/DeviceSeatsPanel'
import {
  listAutoBackups, restoreAutoBackup, downloadAutoBackup, saveAutoBackup,
} from '../lib/localAutoBackup'
import { readAccessStatus, normalizedPlan } from '../lib/accessControl'
import { readProfilePrefs, saveProfilePrefs } from '../lib/profilePreferences'
import CompanyProfileForm from '../components/CompanyProfileForm'
import ThemePicker from '../components/ThemePicker'
import LayoutSettingsCard from '../components/LayoutSettingsCard'
import DisplaySettingsCard from '../components/DisplaySettingsCard'
import CompanyLogoField from '../components/CompanyLogoField'
import { companyToForm, formToCompanyPayload, validateCompanyForm } from '../lib/companyProfile'
import { loadDemoWorkspace } from '../lib/demoData'
import { downloadPopiaExport } from '../lib/popiaExport'
import { listRecycleBin, restoreFromBin, purgeBinEntry, emptyRecycleBin } from '../lib/recycleBin'
import { runServiceHealthChecks } from '../lib/serviceHealth'
import { applyPaymentWebhookEvent } from '../lib/paymentWebhook'
import { BANK_PRESETS } from '../lib/bankPresets'

export default function Settings() {
  const { user, company, setCompany, toast, refresh, vatEnabled, vatRate, setVatEnabled, setVatRate, theme, setTheme } = useApp()
  const nav = useNavigate()
  const [tab, setTab] = useState('company')
  const [busy, setBusy] = useState(false)
  const [importProgress, setImportProgress] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [autoBackups, setAutoBackups] = useState([])
  const [form, setForm] = useState(() => companyToForm(company))
  const [accessStatus, setAccessStatus] = useState(null)
  const [vatDraft, setVatDraft] = useState(() => ({ enabled: !!vatEnabled, rate: Number(vatRate ?? 0.15) * 100 }))
  const [vatSaving, setVatSaving] = useState(false)
  const [bin, setBin] = useState([])
  const [health, setHealth] = useState(null)
  const [webhookJson, setWebhookJson] = useState('{"status":"paid","invoiceNumber":"","amount":0,"provider":"manual"}')
  const [navigationStyle, setNavigationStyle] = useState(() => {
    try {
      const prefs = JSON.parse(localStorage.getItem('sa_nav_prefs') || '{}')
      return prefs.navigationStyle === 'smart-dock' ? 'smart-dock' : 'command-hub'
    } catch {
      return 'command-hub'
    }
  })
  const [autoLockMinutes, setAutoLockMinutes] = useState(() => {
    const n = Number(readProfilePrefs(user).autoLockMinutes || 5)
    return [5, 15, 30].includes(n) ? String(n) : '5'
  })
  const plan = normalizedPlan(accessStatus)

  useEffect(() => { setVatDraft({ enabled: !!vatEnabled, rate: Number(vatRate ?? 0.15) * 100 }) }, [vatEnabled, vatRate])
  useEffect(() => { setForm(companyToForm(company)) }, [company])
  useEffect(() => { readAccessStatus().then(setAccessStatus).catch(() => {}) }, [])
  useEffect(() => { refreshAutoBackups() }, [])
  useEffect(() => {
    if (tab === 'data') listRecycleBin().then(setBin).catch(() => setBin([]))
  }, [tab])

  const refreshAutoBackups = async () => {
    try { setAutoBackups(await listAutoBackups()) } catch { setAutoBackups([]) }
  }

  const importDeviceBackup = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const sizeMb = file.size / (1024 * 1024)
    const confirmed = window.confirm(
      `Restore this company backup and replace the current local workspace?\n\nFile size: ${sizeMb.toFixed(1)} MB\nA recovery snapshot will be saved first. Keep this page open until the restore finishes.`
    )
    if (!confirmed) { e.target.value = ''; return }
    setBusy(true)
    setImportProgress({ phase: 'backup', percent: 1, message: 'Saving a recovery copy before import…', rows: 0 })
    try {
      try { await saveAutoBackup({ reason: 'pre-import' }) } catch (err) { console.warn('[backup] pre-import snapshot', err) }
      setImportProgress({ phase: 'reading', percent: 3, message: 'Streaming backup file…', rows: 0 })
      const stats = await importBackupFromFile(file, {
        allowPartial: true,
        estimatedBytes: file.size,
        onProgress: setImportProgress,
      })
      await refresh()
      await refreshAutoBackups()
      toast(`Backup restored (${stats.rows || 0} records)`, 'success')
    } catch (err) {
      console.error(err)
      toast(err?.message || 'Restore failed — your previous workspace was not replaced', 'error')
    } finally {
      setBusy(false)
      setImportProgress(null)
      e.target.value = ''
    }
  }

  const clearWorkspaceSafely = () => {
    setConfirm({
      title: 'Clear local workspace?',
      message: 'Invoices, clients and products on this device will be removed. A recovery snapshot is saved first. Account and licence data stay on the device.',
      confirmLabel: 'Clear workspace',
      onConfirm: async () => {
        setConfirm(null)
        setBusy(true)
        try {
          try { await saveAutoBackup({ reason: 'pre-clear' }) } catch {}
          await db.clearActiveWorkspace()
          await refresh()
          toast('Workspace cleared', 'success')
        } catch (err) {
          toast(err?.message || 'Could not clear workspace', 'error')
        } finally {
          setBusy(false)
        }
      },
    })
  }

  const saveVatPreferences = async () => {
    setVatSaving(true)
    try {
      const enabled = !!vatDraft.enabled
      const rate = Math.max(0, Math.min(100, Number(vatDraft.rate) || 0)) / 100
      await db.setSetting('vatEnabled', enabled)
      await db.setSetting('vatRate', rate)
      setVatEnabled(enabled)
      setVatRate(rate)
      toast(enabled ? `VAT on at ${(rate * 100).toFixed(0)}%` : 'VAT turned off for new documents', 'success')
    } catch (err) {
      toast(err?.message || 'Could not save VAT preferences', 'error')
    } finally {
      setVatSaving(false)
    }
  }

  const saveCompany = async () => {
    const errors = validateCompanyForm(form)
    if (Array.isArray(errors) ? errors.length : errors) {
      toast(Array.isArray(errors) ? errors[0] : errors, 'error')
      return
    }
    setBusy(true)
    try {
      const payload = {
        ...formToCompanyPayload(form),
        id: company?.id || form.id || 'main',
        updatedAt: new Date().toISOString(),
      }
      const saved = await db.saveCompany(payload)
      if (typeof db.setActiveCompany === 'function') await db.setActiveCompany(saved.id)
      setCompany(saved)
      toast('Company saved', 'success')
    } catch (e) {
      toast(e?.message || 'Save failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  const saveNavigationStyle = () => {
    try {
      const current = JSON.parse(localStorage.getItem('sa_nav_prefs') || '{}')
      const next = { ...current, navigationStyle }
      localStorage.setItem('sa_nav_prefs', JSON.stringify(next))
      window.dispatchEvent(new CustomEvent('sa-nav-prefs', { detail: next }))
      toast(navigationStyle === 'smart-dock' ? 'Smart Navigation Dock selected' : 'Command Hub selected', 'success')
    } catch (error) {
      toast(error?.message || 'Could not save navigation preference', 'error')
    }
  }

  const tabs = [
    { id: 'company', label: 'Company' },
    { id: 'data', label: 'Backup' },
    { id: 'cloud', label: 'Cloud' },
    { id: 'look', label: 'Look & feel' },
    { id: 'navigation', label: 'Navigation' },
    { id: 'display', label: 'Display' },
    { id: 'security', label: 'Security' },
    { id: 'business', label: 'Business tools' },
    { id: 'workflow', label: 'Workflow' },
    { id: 'communications', label: 'Communications' },
    { id: 'integrations', label: 'Integrations' },
    { id: 'ops', label: 'Advanced' },
  ]

  return (
    <PageFade>
      <div className="settings-page">
        <div className="page-header">
          <div>
            <h1>Settings</h1>
            <p className="subtitle">Workspace · v{APP_VERSION} · plan {plan || 'trial'} · {SA_CONFIG.productEmail || 'sainvoicepro@gmail.com'}</p>
          </div>
        </div>

        <div role="tablist" aria-label="Settings sections" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          {tabs.map((item) => (
            <button key={item.id} type="button" role="tab" data-testid={`settings-tab-${item.id}`}
              aria-selected={tab === item.id} className={tab === item.id ? 'btn btn-primary' : 'btn btn-ghost'}
              onClick={() => setTab(item.id)}>{item.label}</button>
          ))}
        </div>

        {tab === 'company' && (
          <>
          <div className="card form-grid" style={{ marginTop: 12 }}>
            <h3 style={{ marginTop: 0 }}>Company profile</h3>
            <CompanyLogoField form={form} setForm={setForm} />
            <CompanyProfileForm form={form} setForm={setForm} />
            <LoadingButton className="btn btn-primary" busy={busy} onClick={saveCompany}>Save company profile</LoadingButton>
          </div>
          <div className="card form-grid" style={{ marginTop: 12 }}>
            <h3 style={{ marginTop: 0 }}>VAT (South Africa)</h3>
            <p className="muted" style={{ marginTop: 0 }}>Controls tax invoices, PDF totals, and default document type. Existing invoices keep the VAT state they were saved with.</p>
            <label className="label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input type="checkbox" checked={!!vatDraft.enabled} onChange={(e) => setVatDraft((d) => ({ ...d, enabled: e.target.checked }))} />
              Charge VAT on new invoices & quotes
            </label>
            <label className="label" htmlFor="vat-rate">VAT rate (%)</label>
            <input id="vat-rate" className="input" type="number" min={0} max={100} step={0.5} disabled={!vatDraft.enabled}
              value={vatDraft.rate}
              onChange={(e) => setVatDraft((d) => ({ ...d, rate: e.target.value }))} />
            <LoadingButton className="btn btn-primary" busy={vatSaving} onClick={saveVatPreferences}>Save VAT preferences</LoadingButton>
          </div>
          </>
        )}

        {tab === 'data' && (
          <div className="card form-grid" style={{ marginTop: 12 }}>
            <h3 style={{ marginTop: 0 }}>Data & backup</h3>
            <p className="muted">Download a full JSON backup, or restore from a previous export. Large files use streaming import so low-memory Android devices do not crash.</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <LoadingButton className="btn btn-primary" busy={busy} onClick={async () => {
                setBusy(true)
                try {
                  const result = await downloadBackupStreaming({})
                  toast(`Backup downloaded (${result.rows || 0} records)`, 'success')
                } catch (err) {
                  if (err?.name !== 'AbortError') toast(err?.message || 'Download failed', 'error')
                } finally { setBusy(false) }
              }}>Download backup JSON</LoadingButton>
              <label className="btn btn-outline" style={{ cursor: busy ? 'not-allowed' : 'pointer' }}>
                Restore backup…
                <input type="file" accept="application/json,.json" hidden disabled={busy} onChange={importDeviceBackup} data-testid="settings-import-backup" />
              </label>
              <button type="button" className="btn btn-ghost" disabled={busy} onClick={clearWorkspaceSafely}>Clear workspace</button>
              <LoadingButton className="btn btn-outline" busy={busy} onClick={async () => {
                setBusy(true)
                try {
                  await loadDemoWorkspace({ companyName: company?.name })
                  await refresh()
                  toast('Demo data loaded (Acme client, sample invoice/quote/job)', 'success')
                } catch (e) {
                  toast(e?.message || 'Demo load failed', 'error')
                } finally { setBusy(false) }
              }}>Load demo data</LoadingButton>
              <LoadingButton className="btn btn-outline" busy={busy} onClick={async () => {
                setBusy(true)
                try {
                  await downloadPopiaExport()
                  toast('POPIA data-subject export downloaded', 'success')
                } catch (e) {
                  toast(e?.message || 'POPIA export failed', 'error')
                } finally { setBusy(false) }
              }}>POPIA export (JSON)</LoadingButton>
            </div>
            {importProgress && (
              <div className="card" style={{ marginTop: 12, padding: 12 }} data-testid="import-progress">
                <strong>{importProgress.message || importProgress.phase}</strong>
                <div style={{ marginTop: 6, height: 8, background: 'var(--border,#334155)', borderRadius: 4 }}>
                  <div style={{ width: `${Math.min(100, Number(importProgress.percent) || 0)}%`, height: '100%', background: 'var(--accent,#0d9488)', borderRadius: 4 }} />
                </div>
                <p className="muted" style={{ fontSize: 12, margin: '6px 0 0' }}>{importProgress.rows || 0} rows</p>
              </div>
            )}
            <h4>Recovery snapshots</h4>
            {autoBackups.length === 0 && <p className="muted">No local recovery snapshots yet.</p>}
            {autoBackups.map((b) => (
              <div key={b.id} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
                <span className="muted" style={{ fontSize: 12 }}>{b.at || b.id} {b.reason ? `· ${b.reason}` : ''}</span>
                <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={async () => {
                  setBusy(true)
                  try {
                    await restoreAutoBackup(b.id, { confirmed: true })
                    await refresh()
                    toast('Recovery snapshot restored', 'success')
                  } catch (err) {
                    toast(err?.message || 'Restore failed', 'error')
                  } finally { setBusy(false) }
                }}>Restore</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => downloadAutoBackup(b.id)}>Download</button>
              </div>
            ))}
            <h4>Recycle bin</h4>
            <p className="muted" style={{ fontSize: 12 }}>Soft-deleted records can be restored.</p>
            {bin.length === 0 && <p className="muted">Bin is empty.</p>}
            {bin.slice(0, 20).map((e) => (
              <div key={e.id} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                <span className="muted" style={{ fontSize: 12 }}>{e.store} · {e.originalId} · {e.deletedAt}</span>
                <button type="button" className="btn btn-outline btn-sm" onClick={async () => {
                  await restoreFromBin(e.id)
                  setBin(await listRecycleBin())
                  await refresh()
                  toast('Restored from bin', 'success')
                }}>Restore</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={async () => {
                  await purgeBinEntry(e.id)
                  setBin(await listRecycleBin())
                }}>Purge</button>
              </div>
            ))}
            {bin.length > 0 && (
              <button type="button" className="btn btn-outline btn-sm" onClick={async () => {
                if (!window.confirm('Permanently empty recycle bin?')) return
                await emptyRecycleBin()
                setBin([])
                toast('Recycle bin emptied', 'success')
              }}>Empty bin</button>
            )}
          </div>
        )}

        {tab === 'cloud' && (
          <div style={{ marginTop: 12 }}><CloudSettings /></div>
        )}

        {tab === 'look' && (
          <div className="card form-grid" style={{ marginTop: 12 }}>
            <ThemePicker setTheme={setTheme} toast={toast} />
            <LayoutSettingsCard toast={toast} />
          </div>
        )}

        {tab === 'navigation' && (
          <div className="card form-grid" style={{ marginTop: 12 }}>
            <div>
              <h3 style={{ margin: '0 0 6px' }}>Orb navigation layout</h3>
              <p className="muted" style={{ margin: 0 }}>Choose how the green orb opens your workspace menu. Both layouts use the same categories, tools, permissions and back navigation.</p>
            </div>
            <div role="radiogroup" aria-label="Choose navigation layout" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 12 }}>
              <label htmlFor="navigation-command-hub" style={{ display: 'grid', gap: 10, padding: 14, borderRadius: 16, border: navigationStyle === 'command-hub' ? '2px solid #20D98A' : '1px solid var(--border)', background: navigationStyle === 'command-hub' ? 'rgba(32,217,138,.08)' : 'var(--card)', cursor: 'pointer' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <input id="navigation-command-hub" type="radio" name="navigation-style" value="command-hub" checked={navigationStyle === 'command-hub'} onChange={() => setNavigationStyle('command-hub')} />
                  <strong>Command Hub</strong>
                  {navigationStyle === 'command-hub' ? <span style={{ marginLeft: 'auto', color: '#20D98A', fontSize: 11, fontWeight: 800 }}>SELECTED</span> : null}
                </div>
                <div aria-hidden="true" style={{ minHeight: 116, padding: 10, borderRadius: 12, background: 'linear-gradient(145deg,#0D2B20,#071B14)', display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 7, alignContent: 'center' }}>
                  {['⌂','▤','♙','⚒','R','✉','▥','⚙'].map((icon, index) => <span key={index} style={{ minHeight: 40, display: 'grid', placeItems: 'center', borderRadius: 10, color: '#B8FFD9', background: 'rgba(32,217,138,.13)', border: '1px solid rgba(184,255,217,.15)', fontSize: 18 }}>{icon}</span>)}
                </div>
                <span style={{ fontSize: 13, fontWeight: 700 }}>Category tile grid</span>
                <span className="muted" style={{ fontSize: 12 }}>Opens with a clear grid of large category tiles. Choose one to show its tools in the same navigation frame, with a Back button.</span>
              </label>
              <label htmlFor="navigation-smart-dock" style={{ display: 'grid', gap: 10, padding: 14, borderRadius: 16, border: navigationStyle === 'smart-dock' ? '2px solid #20D98A' : '1px solid var(--border)', background: navigationStyle === 'smart-dock' ? 'rgba(32,217,138,.08)' : 'var(--card)', cursor: 'pointer' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <input id="navigation-smart-dock" type="radio" name="navigation-style" value="smart-dock" checked={navigationStyle === 'smart-dock'} onChange={() => setNavigationStyle('smart-dock')} />
                  <strong>Smart Navigation Dock</strong>
                  {navigationStyle === 'smart-dock' ? <span style={{ marginLeft: 'auto', color: '#20D98A', fontSize: 11, fontWeight: 800 }}>SELECTED</span> : null}
                </div>
                <div aria-hidden="true" style={{ minHeight: 116, padding: 10, borderRadius: 12, background: 'linear-gradient(145deg,#0D2B20,#071B14)', display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 8 }}>
                  <div style={{ display: 'grid', gap: 5 }}>{['Overview','Invoices','Clients','Jobs'].map((label) => <span key={label} style={{ display: 'grid', alignItems: 'center', padding: '4px 6px', borderRadius: 7, color: '#B8FFD9', background: 'rgba(32,217,138,.13)', fontSize: 9 }}>{label}</span>)}</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 6, alignContent: 'center' }}>{['▤','＋','▧','↗'].map((icon, index) => <span key={index} style={{ minHeight: 34, display: 'grid', placeItems: 'center', borderRadius: 9, color: '#B8FFD9', background: 'rgba(32,217,138,.13)', border: '1px solid rgba(184,255,217,.15)' }}>{icon}</span>)}</div>
                </div>
                <span style={{ fontSize: 13, fontWeight: 700 }}>Category dock + tool panel</span>
                <span className="muted" style={{ fontSize: 12 }}>Keeps categories in a compact dock beside the tools panel on larger screens, and adapts to a compact scrollable category strip on smaller phones.</span>
              </label>
            </div>
            <p className="muted" style={{ fontSize: 12, margin: 0 }}>The orb remains the single entry point. Swipe up or tap it to open the menu. Your selection is saved on this device and applied immediately.</p>
            <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
              <button type="button" className="btn btn-primary" onClick={saveNavigationStyle}>Save navigation layout</button>
            </div>
          </div>
        )}

        {tab === 'display' && (
          <div className="card" style={{ marginTop: 12 }}>
            <DisplaySettingsCard toast={toast} />
          </div>
        )}

        {tab === 'security' && (
          <div className="card form-grid" style={{ marginTop: 12 }}>
            <h3 style={{ marginTop: 0 }}>Privacy & automatic workspace lock</h3>
            <p className="muted" style={{ marginTop: 0 }}>Automatically lock this workspace after inactivity without signing out, removing your licence or clearing workspace data.</p>
            <label className="label" htmlFor="auto-lock-minutes">Lock after</label>
            <select id="auto-lock-minutes" data-testid="auto-lock-minutes" className="select input" value={autoLockMinutes} onChange={(e) => { const next = [5, 15, 30].includes(Number(e.target.value)) ? e.target.value : '5'; setAutoLockMinutes(next) }}>
              <option value="5">5 minutes</option>
              <option value="15">15 minutes</option>
              <option value="30">30 minutes</option>
            </select>
            <button type="button" className="btn btn-primary" onClick={() => { saveProfilePrefs(user, { autoLockMinutes: Number(autoLockMinutes) }); window.dispatchEvent(new Event('sa-auto-lock-updated')); toast('Security preferences saved', 'success') }}>Save security settings</button>
            <DeviceSeatsPanel toast={toast} />
            <h3>Device access</h3>
            <DeviceAccessPanel toast={toast} userLabel={user?.email} />
          </div>
        )}

        {tab === 'business' && (
          <div className="card form-grid" style={{ marginTop: 12 }}>
            <h3 style={{ marginTop: 0 }}>Business workspace controls</h3>
            <p className="muted">Manage the main areas of your business from one place. Each control opens its dedicated workspace.</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))", gap: 9 }}>
              <Link className="btn btn-outline" to="/invoices">Invoice management</Link>
              <Link className="btn btn-outline" to="/quotes">Quotes & estimates</Link>
              <Link className="btn btn-outline" to="/clients">Client directory</Link>
              <Link className="btn btn-outline" to="/tickets">Jobs & job cards</Link>
              <Link className="btn btn-outline" to="/products">Products & services</Link>
              <Link className="btn btn-outline" to="/accounting">Accounting</Link>
              <Link className="btn btn-outline" to="/expenses">Expenses</Link>
              <Link className="btn btn-outline" to="/employees">Employees & team</Link>
              <Link className="btn btn-outline" to="/branches">Branches</Link>
              <Link className="btn btn-outline" to="/reports">Business reports</Link>
            </div>
          </div>
        )}

        {tab === 'workflow' && (
          <div className="card form-grid" style={{ marginTop: 12 }}>
            <h3 style={{ marginTop: 0 }}>Workflow & automation</h3>
            <p className="muted">Open the tools used to manage recurring work, payment follow-ups and document processing.</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))", gap: 9 }}>
              <Link className="btn btn-outline" to="/recurring">Recurring invoices</Link>
              <Link className="btn btn-outline" to="/wa-chase">Overdue invoice follow-ups</Link>
              <Link className="btn btn-outline" to="/tickets/bill">Combine and bill job cards</Link>
              <Link className="btn btn-outline" to="/payments">Payment tracking</Link>
              <Link className="btn btn-outline" to="/bank">Bank import & matching</Link>
              <Link className="btn btn-outline" to="/documents">Document management</Link>
            </div>
          </div>
        )}

        {tab === 'communications' && (
          <div className="card form-grid" style={{ marginTop: 12 }}>
            <h3 style={{ marginTop: 0 }}>Communications & customer experience</h3>
            <p className="muted">Manage customer conversations, messaging templates and portal access.</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))", gap: 9 }}>
              <Link className="btn btn-outline" to="/inbox">Messages & customer inbox</Link>
              <Link className="btn btn-outline" to="/portal-admin">Client portal administration</Link>
              <Link className="btn btn-outline" to="/wa-templates">WhatsApp templates</Link>
              <Link className="btn btn-outline" to="/sms">SMS gateway</Link>
              <Link className="btn btn-outline" to="/support">Help & support</Link>
            </div>
          </div>
        )}

        {tab === 'integrations' && (
          <div className="card form-grid" style={{ marginTop: 12 }}>
            <h3 style={{ marginTop: 0 }}>Integrations & connected services</h3>
            <p className="muted">Access configuration pages for connected services. Availability depends on your licence and configured credentials.</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))", gap: 9 }}>
              <Link className="btn btn-outline" to="/webhooks">Payment & service webhooks</Link>
              <Link className="btn btn-outline" to="/bank">Bank import connections</Link>
              <Link className="btn btn-outline" to="/license">Licence & subscription</Link>
              <Link className="btn btn-outline" to="/sync">Sync health</Link>
            </div>
          </div>
        )}
        {tab === 'ops' && (
          <div className="card form-grid" style={{ marginTop: 12 }}>
            <h3 style={{ marginTop: 0 }}>Service health</h3>
            <p className="muted">Synthetic checks against licence + sync endpoints.</p>
            <LoadingButton className="btn btn-outline" busy={busy} onClick={async () => {
              setBusy(true)
              try {
                const r = await runServiceHealthChecks()
                setHealth(r)
                toast(r.allOk ? 'All services reachable' : 'One or more services failed', r.allOk ? 'success' : 'warn')
              } catch (e) {
                toast(e?.message || 'Health check failed', 'error')
              } finally { setBusy(false) }
            }}>Run health checks</LoadingButton>
            {health && (
              <pre style={{ fontSize: 11, overflow: 'auto', maxHeight: 200 }}>{JSON.stringify(health, null, 2)}</pre>
            )}
            <h3>Payment webhook replay</h3>
            <p className="muted" style={{ fontSize: 12 }}>Paste a paid event JSON to mark a local invoice paid.</p>
            <textarea className="textarea" rows={4} value={webhookJson} onChange={(e) => setWebhookJson(e.target.value)} />
            <LoadingButton className="btn btn-primary" busy={busy} onClick={async () => {
              setBusy(true)
              try {
                const payload = JSON.parse(webhookJson)
                const r = await applyPaymentWebhookEvent(payload)
                if (!r.ok) throw new Error(r.reason || 'not applied')
                await refresh()
                toast(r.fullyPaid ? 'Invoice marked paid from webhook' : 'Partial payment applied', 'success')
              } catch (e) {
                toast(e?.message || 'Webhook apply failed', 'error')
              } finally { setBusy(false) }
            }}>Apply payment event</LoadingButton>
            <h3>Bank CSV presets</h3>
            <ul className="muted" style={{ fontSize: 13 }}>
              {BANK_PRESETS.map((p) => <li key={p.id}>{p.label}</li>)}
            </ul>
            <p className="muted" style={{ fontSize: 12 }}>Bank import auto-guesses FNB / Standard / Absa / Nedbank / Capitec headers.</p>
            <p><Link to="/bank">Open bank import →</Link> · <Link to="/webhooks">Webhooks →</Link></p>
          </div>
        )}

        {confirm && <ConfirmDialog {...confirm} onCancel={() => setConfirm(null)} />}
      </div>
    </PageFade>
  )
}
