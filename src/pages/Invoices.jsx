import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { formatMoney } from '../lib/money'
import * as db from '../lib/db'
import { deleteWithUndo, undoLast } from '../lib/undo'
import { softDelete } from '../lib/recycleBin'
import { STORES } from '../lib/db'
import {
  SearchInput, FilterChips, StatusBadge, EmptyState, formatDateZA, matchesQuery,
  SortableTh, useSort, ConfirmDialog, relativeTime, daysOverdue, downloadCsv, PageFade,
} from '../components/ui'
import { buildOverdueReminder, toWaNumber, openWhatsApp } from '../lib/share'
import { duplicateInvoice } from '../lib/documentActions'
import CreditNoteModal from '../components/CreditNoteModal'
import PageInsightsBar from '../components/PageInsightsBar'
import { isArchivedInvoice, filterByArchiveView } from '../lib/recordArchive'
import ActionToolbar from '../components/ActionToolbar'
import ActionMenu from '../components/ActionMenu'

export default function Invoices() {
  const { invoices, clients, company, refresh, toast } = useApp()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [archiveView, setArchiveView] = useState(() => {
    try { return localStorage.getItem('sa_invoice_archive_view') || 'active' } catch { return 'active' }
  })
  const [selected, setSelected] = useState({})
  const [confirm, setConfirm] = useState(null)
  const [creditTarget, setCreditTarget] = useState(null)
  const { sort, onSort, apply } = useSort('date', 'desc')

  const counts = useMemo(() => {
    const c = { all: invoices.length, unpaid: 0, partial: 0, paid: 0, overdue: 0, cancelled: 0 }
    for (const i of invoices) {
      const s = i.status || 'unpaid'
      if (c[s] != null) c[s]++
    }
    return c
  }, [invoices])

  const list = useMemo(() => {
    let rows = filterByArchiveView([...invoices], archiveView, isArchivedInvoice)
    if (status !== 'all') rows = rows.filter((i) => (i.status || 'unpaid') === status)
    rows = rows.filter((inv) => {
      const c = clients.find((x) => String(x.id) === String(inv.clientId))
      return matchesQuery(
        { ...inv, clientName: c?.name || '' },
        q,
        ['number', 'status', 'clientName', 'notes', 'promiseNote'],
      )
    })
    return apply(rows, {
      date: (r) => r.date || r.createdAt || '',
      total: (r) => Number(r.total) || 0,
      due: (r) => Number(r.amountDue ?? r.total) || 0,
      client: (r) => {
        const c = clients.find((x) => String(x.id) === String(r.clientId))
        return c?.name || ''
      },
      number: (r) => r.number || '',
      status: (r) => r.status || 'unpaid',
    })
  }, [invoices, clients, q, status, archiveView, apply])

  const selectedIds = Object.keys(selected).filter((id) => selected[id])
  const allVisibleSelected = list.length > 0 && list.every((i) => selected[i.id])

  const toggle = (id) => setSelected((s) => ({ ...s, [id]: !s[id] }))
  const toggleAll = () => {
    if (allVisibleSelected) setSelected({})
    else {
      const next = {}
      for (const i of list) next[i.id] = true
      setSelected(next)
    }
  }

  const remove = (id) => {
    setConfirm({
      title: 'Remove invoice?',
      message: 'Moves to recycle bin. Prefer keeping paid invoices in Archive history instead of deleting.',
      danger: true,
      confirmLabel: 'Remove',
      action: async () => {
        await softDelete(STORES.invoices, id, { reason: 'user-delete' })
        await refresh()
        toast('Invoice moved to recycle bin', 'success')
        setConfirm(null)
      },
    })
  }

  return (
    <PageFade>
      <ActionToolbar
        title="Invoices"
        subtitle="Active billing — paid and cancelled stay in Archive history"
        primary={{ label: 'New invoice', to: '/invoices/new' }}
        secondary={[
          { label: 'Quotes', to: '/quotes' },
          { label: 'Payments', to: '/payments' },
        ]}
        menu={[
          { id: 'multi', label: 'Multi-job bill', to: '/tickets/bill', hint: 'Several job cards → one invoice' },
          { id: 'clients', label: 'Clients', to: '/clients' },
        ]}
      />

      <PageInsightsBar page="invoices" />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12, alignItems: 'center' }}>
        <select
          className="input"
          style={{ width: 'auto' }}
          value={archiveView}
          onChange={(e) => {
            const v = e.target.value
            setArchiveView(v)
            try { localStorage.setItem('sa_invoice_archive_view', v) } catch {}
          }}
          title="Paid and cancelled invoices remain in Archive — not deleted"
        >
          <option value="active">Active invoices</option>
          <option value="archive">Archive (paid / closed)</option>
          <option value="all">All invoices</option>
        </select>
        <SearchInput value={q} onChange={setQ} placeholder="Search invoices…" />
        <FilterChips
          value={status}
          onChange={setStatus}
          options={[
            { id: 'all', label: `All (${counts.all})` },
            { id: 'unpaid', label: `Unpaid (${counts.unpaid})` },
            { id: 'partial', label: `Partial (${counts.partial})` },
            { id: 'overdue', label: `Overdue (${counts.overdue})` },
            { id: 'paid', label: `Paid (${counts.paid})` },
            { id: 'cancelled', label: `Cancelled (${counts.cancelled})` },
          ]}
        />
      </div>

      {!list.length ? (
        <EmptyState
          title={archiveView === 'archive' ? 'No archived invoices' : 'No invoices'}
          hint={archiveView === 'archive' ? 'Paid and cancelled invoices appear here for history.' : 'Create an invoice or snipe one from a job card.'}
        />
      ) : (
        <div className="data-table-wrap">
          <table className="DataTable">
            <thead>
              <tr>
                <th><input type="checkbox" checked={allVisibleSelected} onChange={toggleAll} /></th>
                <SortableTh id="number" label="Number" sort={sort} onSort={onSort} />
                <SortableTh id="client" label="Client" sort={sort} onSort={onSort} />
                <SortableTh id="date" label="Date" sort={sort} onSort={onSort} />
                <SortableTh id="status" label="Status" sort={sort} onSort={onSort} />
                <SortableTh id="total" label="Total" sort={sort} onSort={onSort} />
                <SortableTh id="due" label="Due" sort={sort} onSort={onSort} />
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((inv) => {
                const c = clients.find((x) => String(x.id) === String(inv.clientId))
                const isOpen = ['unpaid', 'partial', 'overdue'].includes(inv.status || 'unpaid')
                return (
                  <tr key={inv.id} className={inv.status === 'overdue' ? 'row-overdue' : ''}>
                    <td><input type="checkbox" checked={!!selected[inv.id]} onChange={() => toggle(inv.id)} /></td>
                    <td><Link to={`/invoices/${inv.id}`}><strong>{inv.number || inv.id}</strong></Link></td>
                    <td>{c?.name || inv.clientName || '—'}</td>
                    <td>{formatDateZA(inv.date || inv.createdAt)}</td>
                    <td><StatusBadge status={inv.status || 'unpaid'} /></td>
                    <td>{formatMoney(inv.total)}</td>
                    <td>{isOpen ? formatMoney(inv.amountDue ?? inv.total) : '—'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center', justifyContent: 'flex-end' }}>
                        <Link className="btn btn-ghost btn-sm" to={`/invoices/${inv.id}`}>Open</Link>
                        <ActionMenu
                          label="⋯"
                          size="sm"
                          items={[
                            { id: 'open', label: 'Open invoice', to: `/invoices/${inv.id}` },
                            { id: 'client', label: 'Clients list', to: '/clients', hint: c?.name || '' },
                            {
                              id: 'del',
                              label: 'Delete',
                              danger: true,
                              hint: 'Recycle bin',
                              onClick: () => remove(inv.id),
                            },
                          ]}
                        />
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {confirm && <ConfirmDialog {...confirm} onCancel={() => setConfirm(null)} onConfirm={() => confirm?.action?.()} />}
      {creditTarget && <CreditNoteModal invoice={creditTarget} onClose={() => setCreditTarget(null)} />}
    </PageFade>
  )
}
