import React, { useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { formatMoney } from '../lib/money'
import { applyClientApproval, jobReference } from '../lib/jobCardApproval'
import { fireWebhook } from '../lib/webhooks'
import { CLIENT_PORTAL_URL, SYNC_API_URL } from '../config'

function cardStyle() {
  return {
    background: 'var(--card, #111827)',
    border: '1px solid var(--border, rgba(148,163,184,.2))',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  }
}

function formatDate(v) {
  if (!v) return '—'
  try {
    return new Date(v).toLocaleDateString('en-ZA')
  } catch {
    return String(v)
  }
}

function StatusPill({ status }) {
  const s = String(status || '').toLowerCase()
  const map = {
    unpaid: { bg: 'rgba(251,191,36,.18)', color: '#b45309', label: 'Unpaid' },
    partial: { bg: 'rgba(59,130,246,.18)', color: '#1d4ed8', label: 'Partial' },
    overdue: { bg: 'rgba(239,68,68,.18)', color: '#b91c1c', label: 'Overdue' },
    paid: { bg: 'rgba(16,185,129,.18)', color: '#059669', label: 'Paid' },
    open: { bg: 'rgba(59,130,246,.18)', color: '#1d4ed8', label: 'Open' },
    in_progress: { bg: 'rgba(168,85,247,.18)', color: '#7e22ce', label: 'In progress' },
    waiting: { bg: 'rgba(251,191,36,.18)', color: '#b45309', label: 'Waiting' },
    resolved: { bg: 'rgba(16,185,129,.18)', color: '#059669', label: 'Resolved' },
    closed: { bg: 'rgba(100,116,139,.18)', color: '#475569', label: 'Closed' },
    accepted: { bg: 'rgba(16,185,129,.18)', color: '#059669', label: 'Accepted' },
    rejected: { bg: 'rgba(239,68,68,.18)', color: '#b91c1c', label: 'Rejected' },
    draft: { bg: 'rgba(100,116,139,.18)', color: '#475569', label: 'Draft' },
  }
  const m = map[s] || { bg: 'rgba(100,116,139,.18)', color: '#475569', label: status || '—' }
  return (
    <span style={{ background: m.bg, color: m.color, fontSize: 12, padding: '2px 8px', borderRadius: 999 }}>
      {m.label}
    </span>
  )
}

export default function Portal() {
  const location = useLocation()
  const params = useParams()
  const routeToken = params.token || String(params['*'] || '').split('/')[0] || ''
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)
  const [msg, setMsg] = useState('')
  const [registerEmail, setRegisterEmail] = useState('')
  const [registerPin, setRegisterPin] = useState('')
  const [registerConfirm, setRegisterConfirm] = useState('')
  const [registerBusy, setRegisterBusy] = useState(false)
  const [registerError, setRegisterError] = useState('')
  const [registrationDone, setRegistrationDone] = useState(false)

  useEffect(() => {
    let alive = true
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        const boot = typeof window !== 'undefined' ? window.__SA_PORTAL_DATA__ : null
        if (boot) {
          if (alive) {
            setData(boot)
            try {
              fireWebhook('portal.access', {
                clientId: boot?.client?.id || null,
                source: 'boot',
              })
            } catch {}
          }
          return
        }
        const qs = new URLSearchParams(location.search)
        const token = qs.get('token') || routeToken || localStorage.getItem('sa_portal_token') || ''
        if (!token) {
          if (alive) setError('Open a portal link from your service provider to view this page.')
          return
        }
        const base = SYNC_API_URL || CLIENT_PORTAL_URL || ''
        const url = base
          ? `${String(base).replace(/\/$/, '')}/api/portal/${encodeURIComponent(token)}`
          : `/api/portal/${encodeURIComponent(token)}`
        const res = await fetch(url)
        if (!res.ok) throw new Error('Portal link expired or invalid')
        const json = await res.json()
        if (alive) {
          setData(json)
          try {
            fireWebhook('portal.access', {
              clientId: json?.client?.id || json?.workspace?.client?.id || null,
              source: 'app-portal',
            })
          } catch {}
        }
      } catch (e) {
        if (alive) setError(e?.message || 'Could not load portal')
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => { alive = false }
  }, [location.search, routeToken])

  const inviteToken = new URLSearchParams(location.search).get('token') || routeToken || localStorage.getItem('sa_portal_token') || ''
  const ticketsRaw = data?.tickets || data?.jobs || data?.workspace?.tickets || []
  const tickets = (ticketsRaw || []).filter((t) => !(t?.portalRemoved === true || t?.portalVisible === false))
  const invoicesRaw = data?.invoices || data?.workspace?.invoices || []
  const invoices = (invoicesRaw || []).filter((i) => !(i?.portalRemoved === true || i?.portalVisible === false))
  const quotes = data?.quotes || data?.workspace?.quotes || []
  const client = data?.client || data?.workspace?.client || {}
  const company = data?.company || data?.workspace?.company || {}

  const openInvoices = invoices.filter((i) =>
    ['unpaid', 'partial', 'overdue'].includes(String(i.status || '').toLowerCase()),
  )
  const openJobs = tickets.filter(
    (t) => !['closed', 'resolved', 'cancelled'].includes(String(t.status || '').toLowerCase()),
  )

  const registerPortalAccount = async (event) => {
    event.preventDefault()
    if (registerBusy) return
    const email = String(registerEmail || '').trim().toLowerCase()
    const pin = String(registerPin || '').trim()
    const confirmPin = String(registerConfirm || '').trim()
    const at = email.indexOf('@')
    if (at < 1 || !email.slice(at + 1).includes('.') || email.endsWith('.')) { setRegisterError('Enter a valid email address.'); return }
    if (pin.length < 6 || pin.length > 12) { setRegisterError('Choose a PIN between 6 and 12 characters.'); return }
    if (pin !== confirmPin) { setRegisterError('The PIN entries do not match.'); return }
    setRegisterBusy(true)
    setRegisterError('')
    try {
      const baseValue = String(SYNC_API_URL || '')
      const base = baseValue.endsWith('/') ? baseValue.slice(0, -1) : baseValue
      const response = await fetch(base + '/api/client-portal/register-from-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteToken, name: client?.name || '', email, pin }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result?.message || result?.error || 'Registration could not be completed. Check your invitation and try again.')
      if (!result?.token) throw new Error('The portal server did not return a secure sign-in session.')
      setRegistrationDone(true)
      setRegisterPin('')
      setRegisterConfirm('')
    } catch (err) {
      setRegisterError(err?.message || 'Registration failed. Please try again.')
    } finally {
      setRegisterBusy(false)
    }
  }

  const decideJob = async (ticket, decision) => {
    setBusyId(ticket.id)
    setMsg('')
    try {
      const next = await applyClientApproval(ticket.id, decision, {
        note: decision === 'approve' ? 'Client approved via portal' : 'Client rejected via portal',
      })
      setData((prev) => {
        if (!prev) return prev
        const list = (prev.tickets || prev.jobs || []).map((x) =>
          String(x.id) === String(ticket.id) ? { ...x, ...next } : x,
        )
        return { ...prev, tickets: list, jobs: list }
      })
      setMsg(decision === 'approve' ? 'Job approved — now open on the desk.' : 'Job rejected — remains draft.')
    } catch (e) {
      try {
        const qs = new URLSearchParams(location.search)
        const token = qs.get('token') || params.token || localStorage.getItem('sa_portal_token') || ''
        const base = SYNC_API_URL || ''
        const url = base
          ? `${String(base).replace(/\/$/, '')}/api/portal/${encodeURIComponent(token)}/jobs/${encodeURIComponent(ticket.id)}/approval`
          : `/api/portal/${encodeURIComponent(token)}/jobs/${encodeURIComponent(ticket.id)}/approval`
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ decision, note: decision === 'approve' ? 'approved' : 'rejected' }),
        })
        if (!res.ok) throw new Error(e?.message || 'Approval failed')
        setData((prev) => {
          if (!prev) return prev
          const list = (prev.tickets || prev.jobs || []).map((x) =>
            String(x.id) === String(ticket.id)
              ? {
                  ...x,
                  approvalStatus: decision === 'approve' ? 'approved' : 'rejected',
                  status: decision === 'approve' ? 'open' : 'draft',
                }
              : x,
          )
          return { ...prev, tickets: list, jobs: list }
        })
        setMsg(decision === 'approve' ? 'Job approved.' : 'Job rejected.')
      } catch (err) {
        setMsg(err?.message || e?.message || 'Could not save decision')
      }
    } finally {
      setBusyId(null)
    }
  }

  if (loading) return <div style={{ padding: 24 }}>Loading portal…</div>
  if (error) return <div style={{ padding: 24 }}><h1>Client portal</h1><p>{error}</p></div>

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: 16 }}>
      <header style={{ marginBottom: 20 }}>
        <div className="muted" style={{ fontSize: 13 }}>{company?.name || 'Service portal'}</div>
        <h1 style={{ margin: '4px 0' }}>Hello{client?.name ? `, ${client.name}` : ''}</h1>
        <p className="muted" style={{ margin: 0 }}>Invoices, quotes, and job history for your account.</p>
      </header>
      {msg ? <div style={{ ...cardStyle(), marginBottom: 16 }}>{msg}</div> : null}

      {inviteToken ? (
        <section aria-labelledby="portal-registration-title" style={{ ...cardStyle(), marginBottom: 24 }}>
          {registrationDone ? (
            <>
              <h2 id="portal-registration-title" style={{ fontSize: 18, margin: '0 0 8px' }}>Registration complete</h2>
              <p>Your customer portal account is ready. Use your email address and PIN to sign in securely.</p>
              <a className="btn btn-primary" href={CLIENT_PORTAL_URL || '/client-portal/'}>Open customer portal sign-in</a>
            </>
          ) : (
            <>
              <h2 id="portal-registration-title" style={{ fontSize: 18, margin: '0 0 8px' }}>Register for your customer portal</h2>
              <p className="muted" style={{ marginTop: 0 }}>Use the email address your service provider has on file and create a private PIN for future sign-ins.</p>
              <form onSubmit={registerPortalAccount} style={{ display: 'grid', gap: 10 }}>
                <label htmlFor="portal-register-email">Email address</label>
                <input id="portal-register-email" type="email" autoComplete="email" required value={registerEmail} onChange={(event) => setRegisterEmail(event.target.value)} style={{ minHeight: 46, padding: '10px 12px', borderRadius: 9, border: '1px solid var(--border)', background: 'var(--input-bg, transparent)', color: 'inherit', font: 'inherit' }} />
                <label htmlFor="portal-register-pin">Create PIN (6–12 characters)</label>
                <input id="portal-register-pin" type="password" autoComplete="new-password" minLength={6} maxLength={12} required value={registerPin} onChange={(event) => setRegisterPin(event.target.value)} style={{ minHeight: 46, padding: '10px 12px', borderRadius: 9, border: '1px solid var(--border)', background: 'var(--input-bg, transparent)', color: 'inherit', font: 'inherit' }} />
                <label htmlFor="portal-register-confirm">Confirm PIN</label>
                <input id="portal-register-confirm" type="password" autoComplete="new-password" minLength={6} maxLength={12} required value={registerConfirm} onChange={(event) => setRegisterConfirm(event.target.value)} style={{ minHeight: 46, padding: '10px 12px', borderRadius: 9, border: '1px solid var(--border)', background: 'var(--input-bg, transparent)', color: 'inherit', font: 'inherit' }} />
                {registerError ? <p role="alert" style={{ color: '#dc2626', margin: 0 }}>{registerError}</p> : null}
                <button type="submit" className="btn btn-primary" disabled={registerBusy}>{registerBusy ? 'Creating account…' : 'Create portal account'}</button>
              </form>
              <p className="muted" style={{ fontSize: 12, marginBottom: 0 }}>Already registered? <a href={CLIENT_PORTAL_URL || '/client-portal/'}>Open customer portal sign-in</a>.</p>
            </>
          )}
        </section>
      ) : null}

      <section style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 18, margin: '0 0 12px' }}>Open invoices</h2>
        {!openInvoices.length ? (
          <div style={cardStyle()}>No open invoices.</div>
        ) : openInvoices.map((inv) => (
          <div key={inv.id || inv.number} style={cardStyle()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <div>
                <strong>{inv.number || 'Invoice'}</strong> <StatusPill status={inv.status} />
                <div style={{ fontSize: 13, opacity: 0.8, marginTop: 4 }}>Issued {formatDate(inv.date)} · Due {formatDate(inv.dueDate)}</div>
              </div>
              <div style={{ fontWeight: 700 }}>{formatMoney(inv.amountDue ?? inv.total)}</div>
            </div>
          </div>
        ))}
      </section>

      <section style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 18, margin: '0 0 12px' }}>Quotes</h2>
        {!quotes.length ? (
          <div style={cardStyle()}>No quotes shared yet.</div>
        ) : quotes.map((qt) => (
          <div key={qt.id || qt.number} style={cardStyle()}>
            <strong>{qt.number || 'Quote'}</strong> <StatusPill status={qt.status} />
            <div style={{ fontSize: 13, opacity: 0.8, marginTop: 6 }}>{formatDate(qt.date)} · {formatMoney(qt.total)}</div>
          </div>
        ))}
      </section>

      <section style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 18, margin: '0 0 12px' }}>Open jobs</h2>
        {!openJobs.length ? (
          <div style={cardStyle()}>No open jobs right now.</div>
        ) : openJobs.map((t) => (
          <div key={t.id} style={cardStyle()}>
            <strong>{t.title || t.subject || 'Job'}</strong> <StatusPill status={t.status} />
            <div style={{ fontSize: 13, opacity: 0.8, marginTop: 6 }}>{formatDate(t.scheduledDate || t.createdAt)}</div>
          </div>
        ))}
      </section>

      <section>
        <h2 style={{ fontSize: 18, margin: '0 0 12px' }}>Service history & job cards</h2>
        {!tickets.length ? (
          <div style={cardStyle()}>No job cards have been shared with this portal yet.</div>
        ) : tickets.map((t) => (
          <div key={t.id} style={cardStyle()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <strong>{t.title || t.subject || t.number || t.id}</strong>
              <StatusPill status={t.approvalStatus === 'awaiting_client_approval' ? 'waiting' : t.status} />
            </div>
            <div style={{ fontSize: 13, opacity: 0.8, marginTop: 6 }}>
              Job reference: {jobReference(t, client)} · {t.jobType || 'Service'} · {formatDate(t.scheduledDate || t.createdAt)}
            </div>
            {t.approvalStatus === 'awaiting_client_approval' && (
              <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-primary btn-sm" disabled={busyId === t.id} onClick={() => decideJob(t, 'approve')}>
                  {busyId === t.id ? '…' : 'Approve job'}
                </button>
                <button type="button" className="btn btn-outline btn-sm" disabled={busyId === t.id} onClick={() => decideJob(t, 'reject')}>
                  Reject
                </button>
              </div>
            )}
            {t.approvalStatus === 'approved' && (
              <div style={{ fontSize: 12, marginTop: 8, color: '#059669' }}>You approved this job.</div>
            )}
            {t.approvalStatus === 'rejected' && (
              <div style={{ fontSize: 12, marginTop: 8, color: '#b91c1c' }}>You rejected this job (draft on desk).</div>
            )}
          </div>
        ))}
      </section>
    </div>
  )
}
