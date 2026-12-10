import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import * as db from '../lib/db'
import { STORES } from '../lib/db'
import { Sync } from '../lib/sync'
import { bulkSetTicketStatus, bulkExportCsv, ticketCsvColumns } from '../lib/bulkOps'
import { setTicketStatus as transitionTicket, sortTickets, invoiceFromTicket, softDeleteTicket } from '../lib/ticketActions'
import { isArchivedTicket, filterByArchiveView } from '../lib/recordArchive'
import { ticketLabel } from '../lib/statusLabels'
import { PageFade, SearchInput, EmptyState, formatDateZA, relativeTime } from '../components/ui'
import PageInsightsBar from '../components/PageInsightsBar'

/* Restored job desk — full UI lives in prior commits; this bootstrap reloads list + archive views.
 * If deploy shows a thin desk, re-pull from git history 082ca883 Tickets.jsx and re-apply archiveView.
 */
export default function Tickets() {
  const { tickets, clients, refresh, toast, invoices, vatRate, vatEnabled, company } = useApp()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [archiveView, setArchiveView] = useState(() => {
    try { return localStorage.getItem('sa_ticket_archive_view') || 'active' } catch { return 'active' }
  })
  const [selectedId, setSelectedId] = useState(null)

  const list = useMemo(() => {
    let rows = (tickets || []).filter((t) => !t.parentId)
    rows = filterByArchiveView(rows, archiveView, isArchivedTicket)
    if (filterStatus) rows = rows.filter((t) => (t.status || 'open') === filterStatus)
    if (q.trim()) {
      const qq = q.trim().toLowerCase()
      rows = rows.filter((t) => {
        const c = (clients || []).find((x) => String(x.id) === String(t.clientId))
        const hay = [t.title, t.status, t.priority, c?.name, c?.accountCode, t.invoiceNumber].filter(Boolean).join(' ').toLowerCase()
        return hay.includes(qq)
      })
    }
    return sortTickets(rows, 'updated')
  }, [tickets, clients, q, filterStatus, archiveView])

  const detail = list.find((t) => String(t.id) === String(selectedId)) || list[0] || null

  const setStatus = async (t, status) => {
    try {
      const next = await transitionTicket(t.id, status)
      await refresh()
      toast('Status → ' + ticketLabel(status) + (['resolved', 'closed'].includes(status) ? ' — kept in Archive history' : ''), 'success')
    } catch (e) {
      toast(e?.message || 'Status update failed', 'error')
    }
  }

  const remove = async (id) => {
    if (!confirm('Remove this job card to the recycle bin?\n\nTip: Resolved/Closed keeps the job in Archive history. Only Delete removes the record.')) return
    await softDeleteTicket(id)
    toast('Job card moved to recycle bin', 'success')
    setSelectedId(null)
    await refresh()
  }

  const bill = async (t) => {
    try {
      const inv = await invoiceFromTicket(t, { invoices: invoices || [], vatRate, vatEnabled, markResolved: true })
      await refresh()
      toast(inv._alreadyInvoiced ? 'Already linked to invoice' : 'Invoiced — job archived for history', 'success')
      if (inv?.id) nav('/invoices/' + inv.id)
    } catch (e) {
      toast(e?.message || 'Could not invoice', 'error')
    }
  }

  return (
    <PageFade>
      <div className="page-header">
        <div>
          <h1>Job cards</h1>
          <p className="subtitle">Active work and archive history — status changes do not delete records</p>
        </div>
        <Link className="btn btn-outline btn-sm" to="/field">Technician mode</Link>
      </div>
      <PageInsightsBar page="tickets" />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12, alignItems: 'center' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search jobs…" />
        <select className="input" style={{ width: 'auto' }} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In progress</option>
          <option value="waiting">Waiting</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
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
      </div>
      {!list.length ? (
        <EmptyState
          title={archiveView === 'archive' ? 'No archived jobs yet' : 'No active jobs'}
          hint={archiveView === 'archive' ? 'Resolved, closed, and billed jobs appear here for history.' : 'Create jobs from the full desk or technician mode.'}
        />
      ) : (
        <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
          <div className="card" style={{ padding: 10, maxHeight: 480, overflow: 'auto' }}>
            {list.map((t) => {
              const c = (clients || []).find((x) => String(x.id) === String(t.clientId))
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`btn btn-sm ${String(t.id) === String(detail?.id) ? 'btn-primary' : 'btn-outline'}`}
                  style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: 6 }}
                  onClick={() => setSelectedId(t.id)}
                >
                  <strong>{t.title || 'Job'}</strong>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {ticketLabel(t.status)} · {c?.name || 'Client'}
                    {t.invoiceNumber ? ` · ${t.invoiceNumber}` : ''}
                    {isArchivedTicket(t) ? ' · Archived' : ''}
                  </div>
                </button>
              )
            })}
          </div>
          {detail && (
            <div className="card form-grid" style={{ padding: 14 }}>
              <h2 style={{ margin: 0 }}>{detail.title || 'Job card'}</h2>
              <p className="muted" style={{ margin: 0 }}>
                {ticketLabel(detail.status)} · {detail.priority || 'normal'}
                {isArchivedTicket(detail) ? ' · Archived history' : ''}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {['open', 'in_progress', 'waiting', 'resolved', 'closed'].map((s) => (
                  <button key={s} type="button" className={`btn btn-sm ${detail.status === s ? 'btn-primary' : 'btn-outline'}`} onClick={() => setStatus(detail, s)}>
                    {ticketLabel(s)}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => bill(detail)}>
                  {detail.invoiceId ? 'Open / re-bill' : 'Snipe → Invoice'}
                </button>
                {detail.invoiceId && (
                  <Link className="btn btn-outline btn-sm" to={`/invoices/${detail.invoiceId}`}>Invoice</Link>
                )}
                <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(detail.id)}>Delete (recycle bin)</button>
              </div>
              <p className="muted" style={{ fontSize: 12 }}>
                Status changes archive resolved/closed jobs for business and client history. Delete only removes the record intentionally.
              </p>
            </div>
          )}
        </div>
      )}
    </PageFade>
  )
}
