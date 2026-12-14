import React, { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { morphName, viewTransitionNameStyle, navigateWithTransition } from '../lib/viewTransitions'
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
  const nav = useNavigate()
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
      else c.all += 0
    }
    return c
  }, [invoices])

  const clientName = (id) => clients.find((c) => String(c.id) === String(id))?.name || '—'

  const rows = useMemo(() => {
    let list = filterByArchiveView(invoices, archiveView)
    if (status !== 'all') list = list.filter((i) => (i.status || 'unpaid') === status)
    list = list.filter((i) => matchesQuery(i, q, ['number', 'clientName', 'notes', 'status', 'accountRef']))
    return apply(list)
  }, [invoices, archiveView, status, q, apply])

  const remove = (id) => {
    setConfirm({
      title: 'Delete invoice?',
      message: 'Moves to recycle bin (soft delete).',
      confirmLabel: 'Delete',
      danger: true,
      action: async () => {
        await softDelete(STORES.invoices, id, { reason: 'user-delete' })
        await refresh()
        toast?.('Invoice moved to recycle bin', 'success')
        setConfirm(null)
      },
    })
  }

  const openInvoice = (id) => navigateWithTransition(nav, `/invoices/${id}`)

  return (
    <PageFade>
      <ActionToolbar
        title="Invoices"
        subtitle="Track balances, chase overdue, open PDFs"
        primary={{ label: 'New invoice', to: '/invoices/new' }}
        secondary={[
          { label: 'Archive view', onClick: () => {
            const next = archiveView === 'active' ? 'archived' : archiveView === 'archived' ? 'all' : 'active'
            setArchiveView(next)
            try { localStorage.setItem('sa_invoice_archive_view', next) } catch {}
          } },
        ]}
      />
      <PageInsightsBar kind="invoices" />
      <div className="toolbar" style={{ gap: 8, flexWrap: 'wrap' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search invoices…" />
        <FilterChips
          value={status}
          onChange={setStatus}
          options={[
            { id: 'all', label: 'All', count: counts.all },
            { id: 'unpaid', label: 'Unpaid', count: counts.unpaid },
            { id: 'partial', label: 'Partial', count: counts.partial },
            { id: 'paid', label: 'Paid', count: counts.paid },
            { id: 'overdue', label: 'Overdue', count: counts.overdue },
          ]}
        />
        <span className="muted" style={{ fontSize: 12 }}>View: {archiveView}</span>
      </div>

      {!rows.length ? (
        <EmptyState title="No invoices" hint="Create an invoice or change filters." action={<Link className="btn btn-primary" to="/invoices/new">New invoice</Link>} />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <SortableTh id="number" label="Number" sort={sort} onSort={onSort} />
                <SortableTh id="date" label="Date" sort={sort} onSort={onSort} />
                <th>Client</th>
                <SortableTh id="status" label="Status" sort={sort} onSort={onSort} />
                <SortableTh id="total" label="Total" sort={sort} onSort={onSort} align="right" />
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((inv) => (
                <tr key={inv.id}>
                  <td>
                    <Link
                      to={`/invoices/${inv.id}`}
                      style={viewTransitionNameStyle(morphName('inv', inv.id))}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
                        e.preventDefault()
                        openInvoice(inv.id)
                      }}
                    >
                      <strong>{inv.number || inv.id}</strong>
                    </Link>
                  </td>
                  <td>{formatDateZA(inv.date)}</td>
                  <td>{clientName(inv.clientId)}</td>
                  <td><StatusBadge status={inv.status} /></td>
                  <td className="num">{formatMoney(inv.total)}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      <Link
                        className="btn btn-ghost btn-sm"
                        to={`/invoices/${inv.id}`}
                        style={viewTransitionNameStyle(morphName('inv', inv.id))}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
                          e.preventDefault()
                          openInvoice(inv.id)
                        }}
                      >
                        Open
                      </Link>
                      <ActionMenu
                        label="···"
                        items={[
                          {
                            id: 'dup',
                            label: 'Duplicate',
                            onClick: async () => {
                              await duplicateInvoice(inv)
                              await refresh()
                              toast?.('Duplicated', 'success')
                            },
                          },
                          {
                            id: 'del',
                            label: 'Delete',
                            danger: true,
                            onClick: () => remove(inv.id),
                          },
                        ]}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {confirm && <ConfirmDialog {...confirm} onCancel={() => setConfirm(null)} onConfirm={() => confirm?.action?.()} />}
      {creditTarget && <CreditNoteModal invoice={creditTarget} onClose={() => setCreditTarget(null)} />}
    </PageFade>
  )
}
