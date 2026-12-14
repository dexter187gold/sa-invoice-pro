import React, { useMemo, useState, useEffect } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import * as db from '../lib/db'
import { STORES } from '../lib/db'
import { formatMoney, invoiceTotals } from '../lib/money'
import { buildProfessionalPdf, downloadProfessionalPdf, openProfessionalPdf, TEMPLATE_PRESETS } from '../lib/pdfTemplate'
import { fireInvoiceSaveWebhooks, shareInvoiceWithOptionalJob } from '../lib/invoiceOutbound'
import { morphName, viewTransitionNameStyle, navigateWithTransition } from '../lib/viewTransitions'
import LinkedJobsPanel from '../components/LinkedJobsPanel'
import { invoiceReference, jobReference } from '../lib/jobCardApproval'
import { loadInvoiceLayout, DEFAULT_LAYOUT } from '../lib/invoiceLayout'
import { Sync } from '../lib/sync'
import SignaturePad from '../components/SignaturePad'

function addDays(iso, n) {
  const d = new Date(iso || Date.now())
  d.setDate(d.getDate() + (Number(n) || 0))
  return d.toISOString().slice(0, 10)
}

export default function InvoiceEdit() {
  const { id } = useParams()
  const isNew = !id || id === 'new'
  const { clients, invoices, tickets, payments, vatRate, vatEnabled, refresh, toast, company } = useApp()
  const nav = useNavigate()
  const existing = invoices.find((i) => String(i.id) === String(id))
  const invPayments = payments.filter((p) => String(p.invoiceId) === String(id))

  const [layout, setLayout] = useState(DEFAULT_LAYOUT)
  const [clientId, setClientId] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [dueDate, setDueDate] = useState('')
  const [status, setStatus] = useState('unpaid')
  const [notes, setNotes] = useState('')
  const [templateId, setTemplateId] = useState('standard')
  const [lines, setLines] = useState([{ description: '', qty: 1, price: 0 }])
  const [searchParams] = useSearchParams()
  const ticketParam = searchParams.get('ticket')
  const [ticketId, setTicketId] = useState(ticketParam || '')
  const [clientSignature, setClientSignature] = useState('')

  useEffect(() => {
    loadInvoiceLayout().then((L) => {
      setLayout(L)
      if (isNew) {
        setTemplateId(L.defaultTemplateId || 'standard')
        setNotes(L.defaultNotes || '')
        setDueDate(addDays(new Date().toISOString().slice(0, 10), L.defaultDueDays ?? 7))
      }
    }).catch(() => {})
  }, [isNew])

  useEffect(() => {
    if (!isNew || !ticketParam) return
    let cancelled = false
    ;(async () => {
      try {
        const all = await db.getAll(STORES.tickets)
        const tix = (all || []).find((x) => String(x.id) === String(ticketParam))
        if (!tix || cancelled) return
        setTicketId(tix.id)
        if (tix.clientId) setClientId(String(tix.clientId))
        const desc = [tix.title || tix.subject, tix.workDone || tix.description || tix.notes].filter(Boolean).join(' — ')
        const labour = Number(tix.labourAmount || tix.amount || 0)
        if (desc) setLines([{ description: desc.slice(0, 500), qty: 1, price: labour || 0 }])
        setNotes([tix.notes, tix.workDone ? `Work done: ${tix.workDone}` : '', `Job ref: ${jobReference(tix, clients.find((c) => String(c.id) === String(tix.clientId)) || {})}`].filter(Boolean).join('\n'))
        toast?.('Job loaded into invoice', 'success')
      } catch (e) { console.warn(e) }
    })()
    return () => { cancelled = true }
  }, [isNew, ticketParam, clients])

  useEffect(() => {
    if (!existing) return
    setClientId(existing.clientId || '')
    setDate((existing.date || '').slice(0, 10) || date)
    setDueDate((existing.dueDate || '').slice(0, 10))
    setStatus(existing.status || 'unpaid')
    setNotes(existing.notes || '')
    setTemplateId(existing.templateId || 'standard')
    setLines(existing.lines?.length ? existing.lines : [{ description: '', qty: 1, price: 0 }])
    setClientSignature(existing.clientSignature || '')
    setTicketId(existing.ticketId || '')
  }, [existing])

  const totals = useMemo(() => invoiceTotals(lines, vatRate, vatEnabled), [lines, vatRate, vatEnabled])
  const paidSum = invPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0) || Number(existing?.amountPaid) || 0
  const balance = Math.max(0, totals.total - paidSum)
  const client = clients.find((c) => String(c.id) === String(clientId))
  const invNumber = existing?.number || `INV-${new Date().getFullYear()}-${String(invoices.length + 1).padStart(4, '0')}`

  const addLine = () => setLines((L) => [...L, { description: '', qty: 1, price: 0 }])
  const setLine = (i, patch) => setLines((L) => L.map((row, idx) => (idx === i ? { ...row, ...patch } : row)))
  const removeLine = (i) => setLines((L) => L.filter((_, idx) => idx !== i))

  const buildPayload = () => {
    const amountPaid = status === 'paid' ? totals.total : paidSum
    return {
      ...(existing || {}),
      clientId,
      number: invNumber,
      accountRef: invoiceReference({ number: invNumber, id: existing?.id }, client),
      date,
      dueDate: dueDate || date,
      status,
      notes,
      templateId,
      ticketId: ticketId || undefined,
      clientSignature: clientSignature || undefined,
      lines,
      exclusive: totals.exclusive,
      vatEnabled: !!vatEnabled,
      vatRate: Number(vatRate) || 0,
      vatAmount: totals.vat,
      total: totals.total,
      amountPaid,
      amountDue: Math.max(0, totals.total - amountPaid),
      companyName: company?.name,
      updatedAt: new Date().toISOString(),
    }
  }

  const save = async (e) => {
    e.preventDefault()
    if (!clientId) return toast('Select a client', 'error')
    const payload = buildPayload()
    const prevStatus = existing?.status
    if (isNew) await db.add(STORES.invoices, payload)
    else {
      payload.id = existing.id
      await db.put(STORES.invoices, payload)
    }
    await refresh()
    await fireInvoiceSaveWebhooks({ isNew, prevStatus, payload })
    if (Sync.isLoggedIn()) {
      try {
        const c = clients.find((x) => String(x.id) === String(clientId)) || {}
        await Sync.pushInvoiceStatus(Sync.statusFromInvoice(payload, c))
      } catch (err) {
        console.warn('status push', err)
      }
    }
    toast('Invoice saved', 'success')
    navigateWithTransition(nav, '/invoices')
  }

  const doPdf = async (open) => {
    try {
      const payload = existing ? { ...existing, ...buildPayload(), id: existing.id } : buildPayload()
      const opts = { company, client, payments: invPayments, isQuote: false, vatEnabled: !!vatEnabled, vatRate, templateId: payload.templateId || templateId, layout }
      if (open) await openProfessionalPdf(payload, opts)
      else await downloadProfessionalPdf(payload, opts)
      toast(open ? 'Preview opened' : 'PDF downloaded', 'success')
    } catch (err) {
      toast(err.message || String(err), 'error')
    }
  }

  const shareWhatsApp = async () => {
    const c = clients.find((x) => String(x.id) === String(clientId))
    const phone = c?.phone || ''
    const ref = invoiceReference({ number: invNumber, id: existing?.id }, c)
    const caption = [
      `Dear ${c?.name || 'Customer'},`,
      '',
      `Please find attached ${vatEnabled ? 'tax invoice' : 'invoice'} ${invNumber} (${ref}) from ${company?.name || 'SA Invoice Pro'}.`,
      `Invoice date: ${date || '—'}`,
      `Due date: ${dueDate || 'On receipt'}`,
      `Invoice total: ${formatMoney(totals.total)}`,
      `Balance due: ${formatMoney(balance)}`,
      '',
      `Please use reference ${ref} when making payment.`,
      '',
      `Kind regards,\n${company?.name || 'SA Invoice Pro'}`,
    ].filter(Boolean).join('\n')
    try {
      const payload = existing ? { ...existing, ...buildPayload(), id: existing.id } : buildPayload()
      const opts = { company, client: c, payments: invPayments, isQuote: false, vatEnabled: !!vatEnabled, vatRate, templateId: payload.templateId || templateId, layout }
      const doc = await buildProfessionalPdf(payload, opts)
      const fileName = String(invNumber || 'invoice').replace(/[^a-z0-9._-]+/gi, '-') + '.pdf'
      const file = new File([doc.output('blob')], fileName, { type: 'application/pdf' })
      await shareInvoiceWithOptionalJob({
        invoiceFile: file,
        caption,
        fileName,
        ticketId,
        tickets,
        company,
        client: c,
        phone,
        toast,
      })
    } catch (err) {
      toast(err?.message || 'Could not prepare invoice for WhatsApp', 'error')
    }
  }

  const morphStyle = existing?.id ? viewTransitionNameStyle(morphName('inv', existing.id)) : undefined

  return (
    <div className="inv-page motion-fade-in" style={{ fontSize: layout.formFontSize || 14 }}>
      <div className="page-header">
        <div style={morphStyle}>
          <h1>{isNew ? 'New invoice' : invNumber}</h1>
          <p className="muted" style={{ margin: '4px 0 0', fontFamily: 'ui-monospace, monospace', fontSize: 13 }}>
            {invoiceReference({ number: invNumber, id: existing?.id }, client)}
          </p>
          <p className="subtitle">{company?.name || 'SA Invoice Pro'} · ZAR · VAT {vatEnabled ? `${(Number(vatRate) * 100).toFixed(0)}%` : 'off'}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline" onClick={() => navigateWithTransition(nav, '/invoices')}>Back</button>
          <button type="button" className="btn btn-secondary" onClick={() => doPdf(true)}>Preview PDF</button>
          <button type="button" className="btn btn-secondary" onClick={() => doPdf(false)}>Download</button>
          <button type="button" className="btn btn-outline" onClick={shareWhatsApp}>Send PDF + WhatsApp</button>
        </div>
      </div>

      <div className="inv-chips">
        <div className="inv-chip"><div className="k">Number</div><div className="v">{invNumber}</div></div>
        <div className="inv-chip"><div className="k">Account ref</div><div className="v" style={{ fontFamily: 'ui-monospace, monospace' }}>{invoiceReference({ number: invNumber, id: existing?.id }, client)}</div></div>
        <div className="inv-chip"><div className="k">Status</div><div className="v" style={{ textTransform: 'capitalize' }}>{status}</div></div>
        <div className="inv-chip accent"><div className="k">Total</div><div className="v">{formatMoney(totals.total)}</div></div>
        <div className="inv-chip"><div className="k">Balance</div><div className="v">{formatMoney(balance)}</div></div>
      </div>

      <form onSubmit={save}>
        <div className="inv-block">
          <div className="inv-block-head"><h3>Bill to</h3></div>
          <select className="select" value={clientId} onChange={(e) => setClientId(e.target.value)} required>
            <option value="">Select client…</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.accountCode ? `${c.accountCode} · ` : ''}{c.name}</option>
            ))}
          </select>
        </div>

        <LinkedJobsPanel
          invoice={existing}
          client={client}
          tickets={tickets}
          ticketId={ticketId}
          invNumber={invNumber}
          onLink={(jid) => setTicketId(jid || '')}
        />

        <div className="inv-block">
          <div className="form-grid cols-3">
            <div><label className="label">Invoice date</label><input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
            <div><label className="label">Due date</label><input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></div>
            <div>
              <label className="label">Status</label>
              <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
                {['unpaid', 'partial', 'paid', 'overdue', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="inv-block">
          <div className="inv-block-head"><h3>Line items</h3><button type="button" className="btn btn-outline btn-sm" onClick={addLine}>+ Line</button></div>
          {lines.map((row, i) => (
            <div key={i} className="form-grid cols-3" style={{ marginBottom: 8 }}>
              <input className="input" placeholder="Description" value={row.description} onChange={(e) => setLine(i, { description: e.target.value })} />
              <input className="input" type="number" min="0" step="0.01" placeholder="Qty" value={row.qty} onChange={(e) => setLine(i, { qty: e.target.value })} />
              <div style={{ display: 'flex', gap: 6 }}>
                <input className="input" type="number" min="0" step="0.01" placeholder="Price" value={row.price} onChange={(e) => setLine(i, { price: e.target.value })} />
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeLine(i)}>×</button>
              </div>
            </div>
          ))}
          <div className="muted">Exclusive {formatMoney(totals.exclusive)} · VAT {formatMoney(totals.vat)} · Total {formatMoney(totals.total)}</div>
        </div>

        <div className="inv-block">
          <label className="label">Notes</label>
          <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>

        <div className="inv-block">
          <SignaturePad label="Client acceptance signature (optional)" value={clientSignature} onChange={setClientSignature} />
        </div>

        <button type="submit" className="btn btn-primary">Save invoice</button>
      </form>
    </div>
  )
}
