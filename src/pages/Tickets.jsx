import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import * as db from '../lib/db'
import { STORES } from '../lib/db'
import { setTicketStatus as transitionTicket, sortTickets, invoiceFromTicket, softDeleteTicket } from '../lib/ticketActions'
import { isArchivedTicket, filterByArchiveView } from '../lib/recordArchive'
import { ticketLabel } from '../lib/statusLabels'
import { PageFade, SearchInput, EmptyState, formatDateZA } from '../components/ui'
import PageInsightsBar from '../components/PageInsightsBar'
import ActionMenu from '../components/ActionMenu'

const STATUSES = [
  { id: 'open', label: 'Open', color: '#60a5fa' },
  { id: 'in_progress', label: 'In progress', color: '#a78bfa' },
  { id: 'waiting', label: 'Waiting', color: '#fbbf24' },
  { id: 'resolved', label: 'Resolved', color: '#34d399' },
  { id: 'closed', label: 'Closed', color: '#64748b' },
]

export default function Tickets() {
  const { tickets, clients, invoices, refresh, toast, vatRate, vatEnabled } = useApp()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [archiveView, setArchiveView] = useState(() => {
    try { return localStorage.getItem('sa_ticket_archive_view') || 'active' } catch { return 'active' }
  })
  const [view, setView] = useState(() => {
    try { return localStorage.getItem('sa_ticket_view') || 'kanban' } catch { return 'kanban' }
  })
  const [selectedId, setSelectedId] = useState(null)
  const [note, setNote] = useState('')

  const clientOf = useCallback((t) => (clients || []).find((c) => String(c.id) === String(t?.clientId)), [clients])

  const list = useMemo(() => {
    let rows = (tickets || []).filter((t) => !t.parentId)
    rows = filterByArchiveView(rows, archiveView, isArchivedTicket)
    if (filterStatus) rows = rows.filter((t) => (t.status || 'open') === filterStatus)
    if (q.trim()) {
      const qq = q.trim().toLowerCase()
      rows = rows.filter((t) => {
        const c = clientOf(t)
        const hay = [t.title, t.status, t.priority, c?.name, c?.accountCode, t.invoiceNumber, t.siteAddress]
          .filter(Boolean).join(' ').toLowerCase()
        return hay.includes(qq)
      })
    }
    return sortTickets(rows, 'updated')
  }, [tickets, q, filterStatus, archiveView, clientOf])

  const byStatus = useMemo(() => {
    const map = {}
    for (const st of STATUSES) map[st.id] = []
    for (const t of list) {
      const st = t.status || 'open'
      if (!map[st]) map[st] = []
      map[st].push(t)
    }
    return map
  }, [list])

  const detail = list.find((t) => String(t.id) === String(selectedId)) || null

  const setStatus = async (t, status) => {
    try {
      await transitionTicket(t.id, status, note || undefined)
      setNote('')
      await refresh()
      toast('Status → ' + ticketLabel(status) + (['resolved', 'closed'].includes(status) ? ' — Archive history' : ''), 'success')
    } catch (e) {
      try {
        const { withTicketArchivePatch } = await import('../lib/recordArchive.js')
        const next = withTicketArchivePatch(t, { status, note: note || undefined, reason: 'status-archive' })
        await db.put(STORES.tickets, next)
        await refresh()
        toast('Status → ' + ticketLabel(status), 'success')
      } catch (err) {
        toast(err?.message || e?.message || 'Status failed', 'error')
      }
    }
  }

  const bill = async (t) => {
    try {
      const inv = await invoiceFromTicket(t, { invoices: invoices || [], vatRate, vatEnabled, markResolved: true })
      await refresh()
      toast(inv._alreadyInvoiced ? 'Already linked' : 'Snipe complete — job archived for history', 'success')
      if (inv?.id) nav('/invoices/' + inv.id)
    } catch (e) {
      toast(e?.message || 'Could not invoice', 'error')
    }
  }

  const remove = async (id) => {
    if (!confirm('Remove job to recycle bin?\n\nResolved/Closed keeps Archive history.')) return
    await softDeleteTicket(id)
    setSelectedId(null)
    toast('Moved to recycle bin', 'success')
    await refresh()
  }

  const hideFromPortal = async (t) => {
    await db.put(STORES.tickets, { ...t, portalRemoved: true, portalVisible: false, updatedAt: new Date().toISOString() })
    toast('Hidden from client portal', 'success')
    await refresh()
  }

  const setViewMode = (v) => {
    setView(v)
    try { localStorage.setItem('sa_ticket_view', v) } catch {}
  }

  return (
    <PageFade>
      <div className="page-header sa-action-toolbar">
        <div className="sa-action-toolbar__titles">
          <h1 className="sa-action-toolbar__title">Job cards</h1>
          <p className="sa-action-toolbar__sub">Kanban · Snipe → Invoice · Archive history (status never deletes)</p>
        </div>
        <div className="sa-action-toolbar__actions">
          <Link className="btn btn-outline btn-sm" to="/field">Technician</Link>
          <Link className="btn btn-outline btn-sm" to="/tickets/bill">Multi-job bill</Link>
          <Link className="btn btn-primary btn-sm" to="/clients">Clients</Link>
        </div>
      </div>

      <PageInsightsBar page="tickets" />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12, alignItems: 'center' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search jobs…" />
        <select className="input" style={{ width: 'auto' }} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <select
          className="input"
          style={{ width: 'auto' }}
          value={archiveView}
          onChange={(e) => {
            const v = e.target.value
            setArchiveView(v)
            try { localStorage.setItem('sa_ticket_archive_view', v) } catch {}
          }}
        >
          <option value="active">Active jobs</option>
          <option value="archive">Archive (history)</option>
          <option value="all">All jobs</option>
        </select>
        <div className="btn-group" style={{ display: 'flex', gap: 4 }}>
          <button type="button" className={`btn btn-sm ${view === 'kanban' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setViewMode('kanban')}>Board</button>
          <button type="button" className={`btn btn-sm ${view === 'list' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setViewMode('list')}>List</button>
        </div>
      </div>

      {!list.length ? (
        <EmptyState
          title={archiveView === 'archive' ? 'No archived jobs' : 'No active jobs'}
          hint={archiveView === 'archive' ? 'Resolved, closed, and billed jobs land here.' : 'Create work from Technician mode or restore All view.'}
        />
      ) : view === 'kanban' ? (
        <div className="kanban" style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 8 }}>
          {STATUSES.filter((s) => archiveView !== 'active' || !['resolved', 'closed'].includes(s.id)).map((st) => (
            <div key={st.id} className="kanban-col" style={{ minWidth: 220, flex: '1 0 200px', background: 'color-mix(in srgb, var(--card, #0f172a) 80%, transparent)', borderRadius: 12, padding: 8 }}>
              <div className="kanban-col-head" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontWeight: 700 }}>
                <span style={{ color: st.color }}>{st.label}</span>
                <span className="muted">{(byStatus[st.id] || []).length}</span>
              </div>
              <div className="kanban-cards" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(byStatus[st.id] || []).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className="card"
                    style={{
                      textAlign: 'left', padding: 10, cursor: 'pointer',
                      border: String(t.id) === String(selectedId) ? '1px solid var(--primary, #3b82f6)' : undefined,
                    }}
                    onClick={() => setSelectedId(t.id)}
                  >
                    <strong style={{ fontSize: 14 }}>{t.title || 'Job'}</strong>
                    <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                      {clientOf(t)?.name || '—'} · {t.priority || 'normal'}
                      {t.invoiceNumber ? ` · ${t.invoiceNumber}` : ''}
                      {isArchivedTicket(t) ? ' · Archived' : ''}
                    </div>
                    <div style={{ marginTop: 8, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      <span
                        className="btn btn-outline btn-sm"
                        onClick={(e) => { e.stopPropagation(); bill(t) }}
                      >{t.invoiceId ? 'Invoice' : 'Snipe'}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card" style={{ padding: 8 }}>
          {list.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`btn btn-sm ${String(t.id) === String(selectedId) ? 'btn-primary' : 'btn-outline'}`}
              style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: 6 }}
              onClick={() => setSelectedId(t.id)}
            >
              <strong>{t.title || 'Job'}</strong>
              <div className="muted" style={{ fontSize: 12 }}>
                {ticketLabel(t.status)} · {clientOf(t)?.name || '—'}{isArchivedTicket(t) ? ' · Archived' : ''}
              </div>
            </button>
          ))}
        </div>
      )}

      {detail && (
        <div className="card form-grid" style={{ marginTop: 16, padding: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'start' }}>
            <div>
              <h2 style={{ margin: 0 }}>{detail.title || 'Job card'}</h2>
              <p className="muted" style={{ margin: '4px 0 0' }}>
                {ticketLabel(detail.status)} · {detail.priority || 'normal'}
                {isArchivedTicket(detail) ? ' · Archived history' : ''}
                {detail.invoiceNumber ? ` · ${detail.invoiceNumber}` : ''}
              </p>
              <p className="muted" style={{ margin: '4px 0 0', fontSize: 13 }}>
                {clientOf(detail)?.name || detail.contactName || '—'} · {formatDateZA(detail.createdAt)}
              </p>
            </div>
            <ActionMenu
              label="⋯"
              size="sm"
              items={[
                { id: 'bill', label: detail.invoiceId ? 'Open / re-bill' : 'Snipe → Invoice', onClick: () => bill(detail) },
                detail.invoiceId ? { id: 'inv', label: 'Open invoice', to: `/invoices/${detail.invoiceId}` } : null,
                { id: 'hide', label: 'Hide from portal', hint: 'Client will not see this job', onClick: () => hideFromPortal(detail) },
                { id: 'del', label: 'Delete', danger: true, hint: 'Recycle bin', onClick: () => remove(detail.id) },
              ].filter(Boolean)}
            />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {STATUSES.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`btn btn-sm ${detail.status === s.id ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setStatus(detail, s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div>
            <label className="label">Note on status change</label>
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional note…" />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => bill(detail)}>
              {detail.invoiceId ? 'Open / re-bill' : 'Snipe → Invoice'}
            </button>
            {detail.invoiceId && <Link className="btn btn-outline btn-sm" to={`/invoices/${detail.invoiceId}`}>Invoice</Link>}
            <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(detail.id)}>Delete</button>
          </div>
          <p className="muted" style={{ fontSize: 12, margin: 0 }}>
            Resolve/Close archives for business and client history. Delete only removes intentionally.
          </p>
        </div>
      )}
    </PageFade>
  )
}
