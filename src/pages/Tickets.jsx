import React, { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import * as db from '../lib/db'
import { STORES } from '../lib/db'
import { setTicketStatus as transitionTicket, sortTickets, invoiceFromTicket, softDeleteTicket, nextStatuses, canTransition } from '../lib/ticketActions'
import { isArchivedTicket, filterByArchiveView } from '../lib/recordArchive'
import { ticketLabel } from '../lib/statusLabels'
import { PageFade, SearchInput, EmptyState, formatDateZA } from '../components/ui'
import PageInsightsBar from '../components/PageInsightsBar'
import ActionMenu from '../components/ActionMenu'
import { printJobSlip, buildJobCardPdf } from '../lib/ticketPrint'
import { requestClientApproval, jobReference } from '../lib/jobCardApproval'
import { shareFilesWithCaption } from '../lib/pdfOpen'

const STATUSES = [
  { id: 'open', label: 'Open', color: '#60a5fa' },
  { id: 'in_progress', label: 'In progress', color: '#a78bfa' },
  { id: 'waiting', label: 'Waiting', color: '#fbbf24' },
  { id: 'resolved', label: 'Resolved', color: '#34d399' },
  { id: 'closed', label: 'Closed', color: '#64748b' },
]

export default function Tickets() {
  const { tickets, clients, invoices, refresh, toast, vatRate, vatEnabled, company } = useApp()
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
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({
    title: '', clientId: '', status: 'open', priority: 'normal',
    siteAddress: '', scheduledDate: '', notes: '', labourAmount: '',
  })

  const clientOf = useCallback((t) => (clients || []).find((c) => String(c.id) === String(t?.clientId)), [clients])

  const list = useMemo(() => {
    let rows = (tickets || []).filter((t) => !t.parentId)
    rows = filterByArchiveView(rows, archiveView, isArchivedTicket)
    if (filterStatus) rows = rows.filter((t) => (t.status || 'open') === filterStatus)
    if (q.trim()) {
      const qq = q.trim().toLowerCase()
      rows = rows.filter((t) => {
        const c = clientOf(t)
        const hay = [t.title, t.status, t.priority, c?.name, c?.accountCode, t.invoiceNumber, t.siteAddress, jobReference(t, c)]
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
      toast(e?.message || 'Status failed', 'error')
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

  const createJob = async (e) => {
    e?.preventDefault?.()
    if (!form.title.trim()) return toast('Title required', 'error')
    const payload = {
      title: form.title.trim(),
      clientId: form.clientId || '',
      status: form.status || 'open',
      priority: form.priority || 'normal',
      siteAddress: form.siteAddress || '',
      scheduledDate: form.scheduledDate || '',
      notes: form.notes || '',
      labourAmount: Number(form.labourAmount) || 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      statusHistory: [{ status: form.status || 'open', at: new Date().toISOString(), note: 'Created' }],
    }
    try {
      const added = await db.add(STORES.tickets, payload)
      setForm({ title: '', clientId: '', status: 'open', priority: 'normal', siteAddress: '', scheduledDate: '', notes: '', labourAmount: '' })
      setShowCreate(false)
      setSelectedId(added?.id || added)
      await refresh()
      toast('Job card created', 'success')
    } catch (err) {
      toast(err?.message || 'Could not create job', 'error')
    }
  }

  const printJob = (job) => {
    const ok = printJobSlip(job, company || {}, clientOf(job) || {})
    if (!ok) toast('Allow pop-ups to print the job card', 'error')
    else toast('Print dialog opened', 'success')
  }

  const shareJobPdf = async (job) => {
    try {
      const file = await buildJobCardPdf(job, company || {}, clientOf(job) || {})
      if (file) {
        try { await shareFilesWithCaption?.([file], `Job card: ${job.title || job.id}`) } catch {}
        toast('Job card PDF ready', 'success')
      } else toast('Could not build PDF', 'error')
    } catch (e) {
      toast(e?.message || 'PDF share failed', 'error')
    }
  }

  const requestApproval = async (job) => {
    try {
      await requestClientApproval(job.id)
      await refresh()
      toast('Sent for client approval — stays draft until approved', 'success')
    } catch (e) {
      toast(e?.message || 'Could not request approval', 'error')
    }
  }

  const cancelApproval = async (job) => {
    try {
      await db.put(STORES.tickets, {
        ...job,
        approvalStatus: null,
        status: job.status === 'draft' ? 'open' : job.status,
        updatedAt: new Date().toISOString(),
      })
      await refresh()
      toast('Client approval cancelled — job back on desk', 'success')
    } catch (e) {
      toast(e?.message || 'Could not cancel approval', 'error')
    }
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
          <p className="sa-action-toolbar__sub">Status machine · Print · PDF · Client approval · Account-code refs</p>
        </div>
        <div className="sa-action-toolbar__actions">
          <Link className="btn btn-outline btn-sm" to="/field">Technician</Link>
          <Link className="btn btn-outline btn-sm" to="/tickets/bill">Multi-job bill</Link>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowCreate((v) => !v)}>
            {showCreate ? 'Close form' : 'New job'}
          </button>
          <Link className="btn btn-outline btn-sm" to="/clients">Clients</Link>
        </div>
      </div>

      <PageInsightsBar page="tickets" />

      {showCreate && (
        <form className="card form-grid" onSubmit={createJob} style={{ marginBottom: 16, padding: 14 }}>
          <h3 style={{ margin: 0, gridColumn: '1 / -1' }}>New job card</h3>
          <div>
            <label className="label">Title *</label>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required placeholder="e.g. Transformer oil service" />
          </div>
          <div>
            <label className="label">Client</label>
            <select className="input" value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
              <option value="">— Select —</option>
              {(clients || []).map((c) => (
                <option key={c.id} value={c.id}>{c.accountCode ? `${c.accountCode} · ` : ''}{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Priority</label>
            <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div>
            <label className="label">Scheduled date</label>
            <input className="input" type="date" value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} />
          </div>
          <div>
            <label className="label">Site / location</label>
            <input className="input" value={form.siteAddress} onChange={(e) => setForm({ ...form, siteAddress: e.target.value })} placeholder="Address or GPS note" />
          </div>
          <div>
            <label className="label">Labour amount (R)</label>
            <input className="input" type="number" min="0" step="0.01" value={form.labourAmount} onChange={(e) => setForm({ ...form, labourAmount: e.target.value })} />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label className="label">Notes</label>
            <input className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn btn-primary">Create job</button>
            <button type="button" className="btn btn-outline" onClick={() => setShowCreate(false)}>Cancel</button>
          </div>
        </form>
      )}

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
        <div style={{ display: 'flex', gap: 4 }}>
          <button type="button" className={`btn btn-sm ${view === 'kanban' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setViewMode('kanban')}>Board</button>
          <button type="button" className={`btn btn-sm ${view === 'list' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setViewMode('list')}>List</button>
        </div>
      </div>

      {!list.length ? (
        <EmptyState
          title={archiveView === 'archive' ? 'No archived jobs' : 'No active jobs'}
          hint={archiveView === 'archive' ? 'Resolved, closed, and billed jobs land here.' : 'Use New job or Technician mode.'}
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
                      {jobReference(t, clientOf(t))} · {clientOf(t)?.name || '—'} · {t.priority || 'normal'}
                      {t.invoiceNumber ? ` · ${t.invoiceNumber}` : ''}
                      {isArchivedTicket(t) ? ' · Archived' : ''}
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <span className="btn btn-outline btn-sm" onClick={(e) => { e.stopPropagation(); bill(t) }}>
                        {t.invoiceId ? 'Invoice' : 'Snipe'}
                      </span>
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
                {jobReference(t, clientOf(t))} · {ticketLabel(t.status)} · {clientOf(t)?.name || '—'}{isArchivedTicket(t) ? ' · Archived' : ''}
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
                {jobReference(detail, clientOf(detail))} · {clientOf(detail)?.name || detail.contactName || '—'} · {formatDateZA(detail.createdAt)}
              </p>
            </div>
            <ActionMenu
              label="⋯"
              size="sm"
              items={[
                { id: 'bill', label: detail.invoiceId ? 'Open / re-bill' : 'Snipe → Invoice', onClick: () => bill(detail) },
                detail.invoiceId ? { id: 'inv', label: 'Open invoice', to: `/invoices/${detail.invoiceId}` } : null,
                { id: 'print', label: 'Print job card', onClick: () => printJob(detail) },
                { id: 'pdf', label: 'Share PDF', onClick: () => shareJobPdf(detail) },
                { id: 'approve', label: 'Request client approval', onClick: () => requestApproval(detail) },
                detail.approvalStatus === 'awaiting_client_approval'
                  ? { id: 'cancel-appr', label: 'Cancel client approval', onClick: () => cancelApproval(detail) }
                  : null,
                { id: 'hide', label: 'Hide from portal', onClick: () => hideFromPortal(detail) },
                { id: 'del', label: 'Delete', danger: true, onClick: () => remove(detail.id) },
              ].filter(Boolean)}
            />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {STATUSES.filter((s) => s.id === (detail.status || 'open') || canTransition(detail.status || 'open', s.id)).map((s) => (
              <button
                key={s.id}
                type="button"
                className={`btn btn-sm ${detail.status === s.id ? 'btn-primary' : 'btn-outline'}`}
                disabled={detail.approvalStatus === 'awaiting_client_approval' && s.id !== (detail.status || '')}
                title={detail.approvalStatus === 'awaiting_client_approval' ? 'Awaiting client approval on portal' : ''}
                onClick={() => setStatus(detail, s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <p className="muted" style={{ fontSize: 12, margin: 0 }}>
            Allowed next: {(nextStatuses(detail.status || 'open') || []).map((id) => ticketLabel(id)).join(' · ') || '—'}
            {detail.approvalStatus === 'awaiting_client_approval' ? ' · Portal approval pending' : ''}
          </p>
          <div>
            <label className="label">Note on status change</label>
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional note…" />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => bill(detail)}>
              {detail.invoiceId ? 'Open / re-bill' : 'Snipe → Invoice'}
            </button>
            {detail.invoiceId && <Link className="btn btn-outline btn-sm" to={`/invoices/${detail.invoiceId}`}>Invoice</Link>}
            <button type="button" className="btn btn-outline btn-sm" onClick={() => printJob(detail)}>Print</button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => shareJobPdf(detail)}>PDF</button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => requestApproval(detail)}>Client approval</button>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(detail.id)}>Delete</button>
          </div>
        </div>
      )}
    </PageFade>
  )
}
