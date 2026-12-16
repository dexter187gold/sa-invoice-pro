import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import * as db from '../lib/db'
import { STORES } from '../lib/db'
import { APP_VERSION } from '../config'
import AppLogo from '../components/AppLogo'
import { PageFade } from '../components/ui'
import { applyBusinessType, getBusinessType } from '../lib/businessTypes'
import { withBusinessTypeLock } from '../lib/companyVerticalLock'
import {
  companyToForm,
  formToCompanyPayload,
  validateCompanyForm,
  profileCompleteness,
} from '../lib/companyProfile'
import CompanyProfileForm from '../components/CompanyProfileForm'
import ModuleSetupStep from '../components/ModuleSetupStep'
import VatSelector from '../components/VatSelector'

const PHASES = [
  { id: 1, title: 'Personal', blurb: 'Your profile on this workspace' },
  { id: 2, title: 'Company', blurb: 'Business identity, tax & banking' },
  { id: 3, title: 'Preferences', blurb: 'Look, VAT, module pack & finish' },
]

function loadPrefs() {
  try {
    return {
      theme: localStorage.getItem('sa_theme') || 'dark',
      vatEnabled: localStorage.getItem('sa_vat_enabled') !== '0',
      vatRate: Number(localStorage.getItem('sa_vat_rate') || 0.15),
    }
  } catch {
    return { theme: 'dark', vatEnabled: true, vatRate: 0.15 }
  }
}

export default function Setup() {
  const nav = useNavigate()
  const { user, company, setCompany, refresh, toast } = useApp() || {}
  const [phase, setPhase] = useState(1)
  const [companySection, setCompanySection] = useState(1)
  const [busy, setBusy] = useState(false)
  const [personal, setPersonal] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  })
  const [form, setForm] = useState(() => companyToForm(company || {}))
  const [prefs, setPrefs] = useState(loadPrefs)

  const complete = profileCompleteness(form)
  const biz = getBusinessType(form.businessType)

  const onForm = (patch) => setForm((f) => ({ ...f, ...patch }))

  const onPref = (key) => (e) => {
    const v = e?.target?.type === 'checkbox' ? e.target.checked : e.target.value
    setPrefs((p) => ({ ...p, [key]: v }))
  }

  const validatePersonal = () => {
    if (!String(personal.name || '').trim()) return 'Your name is required'
    if (personal.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(personal.email).trim())) {
      return 'Email looks invalid'
    }
    return null
  }

  const savePersonalLocal = async () => {
    const name = String(personal.name || '').trim()
    try {
      localStorage.setItem('sa_user_name', name)
      if (personal.email) localStorage.setItem('sa_user_email', String(personal.email).trim())
      if (personal.phone) localStorage.setItem('sa_user_phone', String(personal.phone).trim())
    } catch {}
  }

  const applyPreferences = () => {
    try {
      localStorage.setItem('sa_theme', prefs.theme || 'dark')
      localStorage.setItem('sa_vat_enabled', prefs.vatEnabled ? '1' : '0')
      localStorage.setItem('sa_vat_rate', String(prefs.vatRate ?? 0.15))
      document.documentElement.setAttribute('data-theme', prefs.theme || 'dark')
    } catch {}
  }

  const next = () => {
    if (phase === 1) {
      const err = validatePersonal()
      if (err) return toast?.(err, 'error')
      setPhase(2)
      return
    }
    if (phase === 2) {
      if (companySection < 4) {
        setCompanySection((s) => s + 1)
        return
      }
      const errors = validateCompanyForm(form)
      if (errors.length) return toast?.(errors[0], 'error')
      setPhase(3)
    }
  }

  const back = () => {
    if (phase === 3) {
      setPhase(2)
      setCompanySection(4)
      return
    }
    if (phase === 2) {
      if (companySection > 1) {
        setCompanySection((s) => s - 1)
        return
      }
      setPhase(1)
    }
  }

  const finish = async (e) => {
    e?.preventDefault?.()
    const err = validatePersonal()
    if (err) {
      setPhase(1)
      return toast?.(err, 'error')
    }
    const errors = validateCompanyForm(form)
    if (errors.length) {
      setPhase(2)
      setCompanySection(1)
      return toast?.(errors[0], 'error')
    }
    setBusy(true)
    try {
      await savePersonalLocal()
      applyPreferences()
      const payload = withBusinessTypeLock(formToCompanyPayload(form), form.businessType)
      const row = await db.saveCompany(payload)
      setCompany?.(row)
      try { applyBusinessType(form.businessType, { force: true, lock: true }) } catch {}
      await refresh?.()
      toast?.('Setup complete — your business module is locked in', 'success')
      nav('/', { replace: true })
    } catch (error) {
      toast?.(error?.message || 'Save failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  const phaseBlurb = useMemo(() => {
    if (phase === 2) return `${PHASES[1].blurb} · section ${companySection}/4 · ${complete.pct}% profile`
    if (phase === 3) return `${PHASES[2].blurb} · ${biz.short} module`
    return PHASES[0].blurb
  }, [phase, companySection, complete.pct, biz.short])

  return (
    <div className="auth-page setup-page">
      <PageFade>
        <div className="auth-card" style={{ maxWidth: 640 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <AppLogo size={40} />
            <div>
              <strong>Workspace setup</strong>
              <div className="muted" style={{ fontSize: 12 }}>{phaseBlurb}</div>
            </div>
          </div>

          <div className="setup-phases" style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            {PHASES.map((p) => (
              <div key={p.id} className={phase === p.id ? 'biz-type-chip' : 'muted'} style={{ fontSize: 11 }}>
                {p.id}. {p.title}
              </div>
            ))}
          </div>

          <form onSubmit={phase === 3 ? finish : (e) => { e.preventDefault(); next() }}>
            {phase === 1 ? (
              <div className="form-grid">
                <label className="label">Your name
                  <input className="input" value={personal.name} onChange={(e) => setPersonal((p) => ({ ...p, name: e.target.value }))} required />
                </label>
                <label className="label">Email
                  <input className="input" type="email" value={personal.email} onChange={(e) => setPersonal((p) => ({ ...p, email: e.target.value }))} />
                </label>
                <label className="label">Phone
                  <input className="input" value={personal.phone} onChange={(e) => setPersonal((p) => ({ ...p, phone: e.target.value }))} />
                </label>
              </div>
            ) : null}

            {phase === 2 ? (
              <CompanyProfileForm form={form} onChange={onForm} section={companySection} />
            ) : null}

            {phase === 3 ? (
              <div>
                <strong style={{ display: 'block', marginBottom: 8 }}>Desk preferences</strong>
                <p className="muted" style={{ fontSize: 13 }}>
                  Desk look and VAT, then finish your <strong>{biz.short}</strong> workspace pack.
                  After you complete setup, this business type is <strong>locked</strong> so the desk stays consistent.
                </p>
                <div className="form-grid" style={{ marginTop: 12 }}>
                  <label className="label">Theme
                    <select className="select" value={prefs.theme} onChange={onPref('theme')}>
                      <option value="dark">Dark</option>
                      <option value="light">Light</option>
                    </select>
                  </label>
                  <VatSelector
                    vatEnabled={prefs.vatEnabled}
                    vatRate={prefs.vatRate}
                    onChange={(patch) => setPrefs((p) => ({ ...p, ...patch }))}
                  />
                </div>
                <ModuleSetupStep businessTypeId={form.businessType} />
              </div>
            ) : null}

            <div style={{ display: 'flex', gap: 8, marginTop: 20, flexWrap: 'wrap' }}>
              {phase > 1 ? (
                <button type="button" className="btn btn-outline" onClick={back}>Back</button>
              ) : null}
              {phase < 3 ? (
                <button type="submit" className="btn btn-primary">Continue</button>
              ) : (
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Saving…' : 'Complete setup & open desk'}
                </button>
              )}
              {phase === 3 ? (
                <button type="button" className="btn btn-ghost" disabled={busy} onClick={finish}>
                  Skip remaining steps & finish
                </button>
              ) : null}
            </div>
          </form>

          <p className="muted" style={{ fontSize: 11, marginTop: 16 }}>SA Invoice Pro {APP_VERSION}</p>
        </div>
      </PageFade>
    </div>
  )
}
