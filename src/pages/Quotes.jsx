import React, { useMemo, useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { formatMoney } from '../lib/money'
import { softDelete } from '../lib/recycleBin'
import ActionToolbar from '../components/ActionToolbar'
import ActionMenu from '../components/ActionMenu'
import { STORES } from '../lib/db'
import {
  SearchInput, FilterChips, StatusBadge, EmptyState, formatDateZA, matchesQuery,
  ConfirmDialog, PageFade,
} from '../components/ui'
import PageInsightsBar from '../components/PageInsightsBar'
import {
  listQueuedPortalDecisions,
  applyQueuedPortalDecisions,
  canConvertQuote,
  convertQuoteToInvoice,
  pullPortalQuoteDecisions,
} from '../lib/quotePortal'

export default function Quotes() {
  const { quotes, clients, invoices, refresh, toast, vatRate, vatEnabled, company } = useApp()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [confirm, setConfirm] = useState(null)
  const [convertingId, setConvertingId] = useState(null)
  const [queue, setQueue] = useState([])

  useEffect(() => {
    setQueue(listQueuedPortalDecisions())
  }, [quotes])

  const counts = useMemo(() => {
    const c = { all: quotes.length, draft: 0, sent: 0, accepted: 0, rejected: 0, converted: 0 }
    for (const qt of quotes) {
      let s = String(qt.status || 'draft').toLowerCase()
      if (s === 'converted') c.converted++
      else if (c[s] != null) c[s]++
      else c.draft++
    }
    return c
  }, [quotes])

  const filtered = useMemo(() => {
    return quotes.filter((qt) => {
      if (status !== 'all' && String(qt.status || 'draft').toLowerCase() !== status) return false
      const c = clients.find((x) => String(x.id) === String(qt.clientId))
      return matchesQuery(
        { ...qt, clientName: c?.name || '' },
        q,
        ['number', 'status', 'clientName', 'portalNote'],
      )
    })
  }, [quotes, clients, q, status])

  const applyQueue = async () => {
    const items = listQueuedPortalDecisions()
    if (!items.length) return toast('No queued decisions', 'info')
    try {
      await applyQueuedPortalDecisions()
      setQueue(listQueuedPortalDecisions())
      await refresh()
      toast('Portal decisions applied', 'success')
    } catch (e) {
      toast(e?.message || 'Apply failed', 'error')
    }
  }

  const pullCloudDecisions = useCallback(async ({ silent } = {}) => {
    try {
      await pullPortalQuoteDecisions?.()
      setQueue(listQueuedPortalDecisions())
      await refresh()
      if (!silent) toast('Cloud decisions pulled', 'success')
    } catch (e) {
      if (!silent) toast(e?.message || 'Pull failed', 'error')
    }
  }, [refresh, toast])

  const convert = async (qt) => {
    setConvertingId(qt.id)
    try {
      const inv = await convertQuoteToInvoice(qt, { invoices, vatRate, vatEnabled, company })
      await refresh()
      toast(`Converted → ${inv?.number || 'invoice'}`, 'success')
      if (inv?.id) nav(`/invoices/${inv.id}`)
    } catch (e) {
      toast(e?.message || 'Convert failed', 'error')
    } finally {
      setConvertingId(null)
    }
  }

  const del = (id) => {
    setConfirm({
      title: 'Delete quote?',
      message: 'Moves to recycle bin (Settings → Backup).',
      danger: true,
      confirmLabel: 'Delete',
      action: async () => {
        await softDelete(STORES.quotes, id, { reason: 'user-delete' })
        await refresh()
        toast('Quote moved to recycle bin', 'success')
        setConfirm(null)
      },
    })
  }

  const chips = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'draft', label: 'Draft', count: counts.draft },
    { id: 'sent', label: 'Sent', count: counts.sent },
    { id: 'accepted', label: 'Accepted', count: counts.accepted },
    { id: 'rejected', label: 'Rejected', count: counts.rejected },
    { id: 'converted', label: 'Converted', count: counts.converted },
  ]

  return (
    <PageFade>
      <ActionToolbar
        title="Quotes"
        subtitle={`Portal Accept → desk · offline queue · convert · ${quotes.length} total`}
        primary={{ label: 'New quote', to: '/quotes/new' }}
        secondary={[
          { label: 'Pull decisions', onClick: () => pullCloudDecisions({ silent: false }) },
          { label: 'Invoices', to: '/invoices' },
        ]}
        menu={[
          { id: 'clients', label: 'Clients', to: '/clients' },
          { id: 'jobs', label: 'Job cards', to: '/tickets' },
        ]}
      />

      <PageInsightsBar page="quotes" />

      {counts.accepted > 0 && (
        <div className="card" style={{ marginBottom: 12, padding: 12, borderLeft: '4px solid var(--green)' }}>
          <strong>{counts.accepted} accepted quote(s)</strong>
          <span className="muted" style={{ marginLeft: 8 }}>Ready to convert to invoice</span>
        </div>
      )}

      {queue.length > 0 && (
        <div className="card" style={{ marginBottom: 12, padding: 12 }}>
          <strong>{queue.length} offline portal decision(s)</strong>
          <button type="button" className="btn btn-primary btn-sm" style={{ marginLeft: 12 }} onClick={applyQueue}>
            Apply queue
          </button>
        </div>
      )}

      <div className="sticky-tools toolbar">
        <SearchInput value={q} onChange={setQ} placeholder="Search quotes…" />
        <FilterChips options={chips} value={status} onChange={setStatus} />
      </div>

      {!filtered.length ? (
        <EmptyState title={quotes.length ? 'No matches' : 'No quotes yet'} hint="Create a quote and share the portal link for client Accept/Decline." />
      ) : (
        filtered.map((qt) => {
          const c = clients.find((x) => String(x.id) === String(qt.clientId))
          const st = String(qt.status || 'draft').toLowerCase()
          const canConv = canConvertQuote(qt)
          return (
            <div key={qt.id} className="card" style={{ padding: 12, marginBottom: 8, display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <div>
                <strong>{qt.number}</strong> · {c?.name || '—'}
                <div className="muted" style={{ fontSize: 13 }}>
                  {formatMoney(qt.total)} · <StatusBadge status={st} />
                  {qt.date ? ` · ${formatDateZA(qt.date)}` : ''}
                  {qt.portalDecision ? ` · portal: ${qt.portalDecision}` : ''}
                </div>
                {qt.portalNote ? <div style={{ fontSize: 12, marginTop: 4 }}>Client note: {qt.portalNote}</div> : null}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                <Link className="btn btn-outline btn-sm" to={`/quotes/${qt.id}/edit`}>Edit</Link>
                {canConv && (
                  <button type="button" className="btn btn-primary btn-sm" disabled={convertingId === qt.id} onClick={() => convert(qt)}>
                    {convertingId === qt.id ? '…' : 'Convert'}
                  </button>
                )}
                <ActionMenu
                  label="⋯"
                  size="sm"
                  items={[
                    { id: 'edit', label: 'Edit quote', to: `/quotes/${qt.id}/edit` },
                    canConv ? { id: 'conv', label: 'Convert to invoice', onClick: () => convert(qt) } : null,
                    st === 'converted' && qt.invoiceId ? { id: 'inv', label: 'Open invoice', to: `/invoices/${qt.invoiceId}` } : null,
                    { id: 'del', label: 'Delete', danger: true, hint: 'Recycle bin', onClick: () => del(qt.id) },
                  ].filter(Boolean)}
                />
              </div>
            </div>
          )
        })
      )}

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.title}
        message={confirm?.message}
        danger={confirm?.danger}
        confirmLabel={confirm?.confirmLabel}
        onCancel={() => setConfirm(null)}
        onConfirm={() => confirm?.action?.()}
      />
    </PageFade>
  )
}
