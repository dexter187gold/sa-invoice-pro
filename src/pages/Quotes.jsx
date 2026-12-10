import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import * as db from '../lib/db'
import { softDelete } from '../lib/recycleBin'
import ActionToolbar from '../components/ActionToolbar'
import ActionMenu from '../components/ActionMenu'
import { STORES } from '../lib/db'
import { formatMoney } from '../lib/money'
import {
  SearchInput, EmptyState, matchesQuery, ConfirmDialog, PageFade, StatusBadge,
  formatDateZA, FilterChips, downloadCsv,
} from '../components/ui'
import {
  listQueuedPortalDecisions,
  clearQueuedPortalDecisions,
  applyPortalDecisionLocally,
  syncPortalDecisionsToDesk,
} from '../lib/portalQuote'
import { Sync } from '../lib/sync'
import { convertQuoteToInvoice, canConvertQuote } from '../lib/quoteConvert'
import PageInsightsBar from '../components/PageInsightsBar'

export default function Quotes() {
  const nav = useNavigate()
  const { quotes, clients, company, vatRate, vatEnabled, refresh, toast } = useApp()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [confirm, setConfirm] = useState(null)
  const [queue, setQueue] = useState([])
  const [convertingId, setConvertingId] = useState(null)

  useEffect(() => {
    setQueue(listQueuedPortalDecisions())
  }, [quotes])

  const counts = useMemo(() => {
    const c = { all: quotes.length, draft: 0, converted: 0, accepted: 0, rejected: 0, expired: 0 }
    for (const qt of quotes) {
      const s = String(qt.status || 'draft').toLowerCase()
      if (s === 'converted') c.converted++
      else if (String(qt.portalDecision || '').toLowerCase() === 'accepted') c.accepted++
      else if (String(qt.portalDecision || '').toLowerCase() === 'rejected') c.rejected++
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
    if (!items.length) return toast('No offline portal decisions queued', 'info')
    let applied = 0
    for (const item of items) {
      try {
        await applyPortalDecisionLocally(item)
        applied++
      } catch {}
    }
    clearQueuedPortalDecisions()
    setQueue([])
    await refresh()
    toast(applied ? `Applied ${applied} portal decision(s)` : 'Queue cleared (no matching local quotes)', 'success')
  }

  const pullCloudDecisions = async ({ silent } = {}) => {
    try {
      if (!Sync.isLoggedIn?.()) {
        if (!silent) toast('Sign in to cloud sync to pull portal decisions', 'info')
        return
      }
      await syncPortalDecisionsToDesk?.()
      setQueue(listQueuedPortalDecisions())
      await refresh()
      if (!silent) toast('Cloud decisions pulled', 'success')
    } catch (e) {
      if (!silent) toast(e?.message || 'Pull failed', 'error')
    }
  }

  const convert = async (qt) => {
    if (!canConvertQuote(qt)) return toast('Quote cannot be converted', 'error')
    setConvertingId(qt.id)
    try {
      const inv = await convertQuoteToInvoice(qt, { invoices: [], vatRate: vatRate ?? 0.15, vatEnabled: !!vatEnabled })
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
          <span className="muted" style={{ marginLeft: 8, fontSize: 13 }}>Ready to convert to invoice when you are.</span>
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
