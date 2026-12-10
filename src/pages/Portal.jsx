import React, { useEffect, useMemo, useState } from 'react'
import { useLocation, useParams, useNavigate } from 'react-router-dom'
import { formatMoney } from '../lib/money'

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
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        // Portal payload may come from server, session, or embedded bootstrap
        const boot = typeof window !== 'undefined' ? window.__SA_PORTAL_DATA__ : null
        if (boot) {
          if (alive) setData(boot)
          return
        }
        const qs = new URLSearchParams(location.search)
        const token = qs.get('token') || params.token || localStorage.getItem('sa_portal_token') || ''
        if (!token) {
          if (alive) setError('Open a portal link from your service provider to view this page.')
          return
        }
        const base = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SYNC_API_URL) || ''
        const url = base ? `${base.replace(/\/$/, '')}/api/portal/${encodeURIComponent(token)}` : `/api/portal/${encodeURIComponent(token)}`
        const res = await fetch(url)
        if (!res.ok) throw new Error('Portal link expired or invalid')
        const json = await res.json()
        if (alive) setData(json)
      } catch (e) {
        if (alive) setError(e?.message || 'Could not load portal')
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => { alive = false }
  }, [location.search, params.token])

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

  if (loading) return <div style={{ padding: 24 }}>Loading portal…</div>
  if (error) return <div style={{ padding: 24 }}><h1>Client portal</h1><p>{error}</p></div>

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: 16 }}>
      <header style={{ marginBottom: 20 }}>
        <div className="muted" style={{ fontSize: 13 }}>{company?.name || 'Service portal'}</div>
        <h1 style={{ margin: '4px 0' }}>Hello{client?.name ? `, ${client.name}` : ''}</h1>
        <p className="muted" style={{ margin: 0 }}>Invoices, quotes, and job history for your account.</p>
      </header>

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
        <h2 style={{ fontSize: 18, margin: '0 0 12px' }}>Service history & job cards (includes completed work)</h2>
        {!tickets.length ? (
          <div style={cardStyle()}>No job cards have been shared with this portal yet.</div>
        ) : tickets.map((t) => (
          <div key={t.id} style={cardStyle()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <strong>{t.title || t.subject || t.number || t.id}</strong>
              <StatusPill status={t.status} />
            </div>
            <div style={{ fontSize: 13, opacity: 0.8, marginTop: 6 }}>
              Job reference: {t.accountCode || t.id || '—'} · {t.jobType || 'Service'} · {formatDate(t.scheduledDate || t.createdAt)}
            </div>
            {Array.isArray(t.attachments) && t.attachments.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <b style={{ fontSize: 13 }}>Job photos & documents</b>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                  {t.attachments.map((file) => (
                    <a key={file.id || file.name} href={file.dataUrl} download={file.name} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                      {file.name || 'Download attachment'}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </section>
    </div>
  )
}
