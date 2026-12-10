import React, { useMemo, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import * as db from '../lib/db'
import { softDelete } from '../lib/recycleBin'
import ActionToolbar from '../components/ActionToolbar'
import { STORES } from '../lib/db'
import { formatMoney } from '../lib/money'
import { Sync } from '../lib/sync'
import { openWhatsApp, openEmail, buildClientStatement } from '../lib/share'
import { downloadStatementPdf } from '../lib/statementPdf'
import { formatDateZA } from '../components/ui'
import {
  SearchInput, EmptyState, matchesQuery, ConfirmDialog, PageFade, ActionMenu, DataTable,
} from '../components/ui'
import PortalCard from '../components/PortalCard'
import { CUSTOMER_ACCOUNT_CATEGORIES, CUSTOMER_PAYMENT_TERMS } from '../lib/customerCategories'
import {
  CLIENT_TAG_PRESETS, normalizeTags, filterClientsByTag, toggleClientTag, clientHasTag,
} from '../lib/clientTags'
import PageInsightsBar from '../components/PageInsightsBar'
import { clientOutstanding } from '../lib/payments'
import { mergeClients } from '../lib/clientActions'

export default function Clients() {
  const { clients, invoices, payments, quotes, tickets, products, services, expenses, company, refresh, toast } = useApp()
  const [q, setQ] = useState('')
  const [tagFilter, setTagFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [confirm, setConfirm] = useState(null)
  const [portalBusyId, setPortalBusyId] = useState(null)
  const [portalCreds, setPortalCreds] = useState(null)
  const [lastPortal, setLastPortal] = useState(null)
  const [mergeTargetId, setMergeTargetId] = useState('')
  const mergeTargetRef = useRef('')
  const [form, setForm] = useState({ name: '', email: '', phone: '', company: '', notes: '', tags: [], accountCategory: 'individual', paymentTerms: 'Due on receipt', creditLimit: '', accountCode: '' })
  const [editingId, setEditingId] = useState(null)

  const balanceByClient = useMemo(() => {
    const map = {}
    for (const c of clients) {
      map[String(c.id)] = clientOutstanding(c.id, invoices, payments)
    }
    return map
  }, [clients, invoices, payments])

  const filtered = useMemo(() => {
    let rows = filterClientsByTag(clients, tagFilter)
    if (categoryFilter !== 'all') rows = rows.filter((client) => (client.accountCategory || 'individual') === categoryFilter)
    rows = rows.filter((c) => matchesQuery(
      { ...c, tagsJoined: normalizeTags(c.tags).join(' ') },
      q,
      ['name', 'email', 'phone', 'company', 'notes', 'tagsJoined', 'accountCategory', 'paymentTerms', 'accountCode'],
    ))
    return rows
  }, [clients, q, tagFilter, categoryFilter])

  const emptyForm = () => ({ name: '', email: '', phone: '', company: '', notes: '', tags: [], accountCategory: 'individual', paymentTerms: 'Due on receipt', creditLimit: '', accountCode: '' })

  const openEdit = (c) => {
    setEditingId(c.id)
    setForm({
      name: c.name || '',
      email: c.email || '',
      phone: c.phone || '',
      company: c.company || '',
      notes: c.notes || '',
      tags: normalizeTags(c.tags),
      accountCategory: c.accountCategory || 'individual',
      paymentTerms: c.paymentTerms || 'Due on receipt',
      creditLimit: c.creditLimit != null ? String(c.creditLimit) : '',
      accountCode: c.accountCode || '',
    })
    try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch {}
  }

  const cancelEdit = () => {
    setEditingId(null)
    setForm(emptyForm())
  }

  const nextAccountCode = () => {
    const used = new Set((clients || []).map((c) => String(c.accountCode || '').toUpperCase()).filter(Boolean))
    let n = (clients || []).length + 1
    for (let i = 0; i < 9999; i++) {
      const code = 'C' + String(n).padStart(4, '0')
      if (!used.has(code)) return code
      n++
    }
    return 'C' + String(Date.now()).slice(-4)
  }

  const save = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return toast('Name required', 'error')
    const payload = {
      name: form.name.trim(),
      email: form.email || '',
      phone: form.phone || '',
      company: form.company || '',
      notes: form.notes || '',
      tags: normalizeTags(form.tags),
      accountCategory: form.accountCategory || 'individual',
      paymentTerms: form.paymentTerms || 'Due on receipt',
      creditLimit: Math.max(0, Number(form.creditLimit) || 0),
      accountCode: (form.accountCode || '').trim().toUpperCase() || nextAccountCode(),
      updatedAt: new Date().toISOString(),
    }
    if (editingId) {
      const prev = (clients || []).find((c) => String(c.id) === String(editingId))
      await db.put(STORES.clients, { ...(prev || {}), ...payload, id: editingId })
      toast('Client updated', 'success')
    } else {
      await db.add(STORES.clients, { ...payload, createdAt: new Date().toISOString() })
      toast('Client saved', 'success')
    }
    setEditingId(null)
    setForm(emptyForm())
    await refresh()
  }

  const cycleTag = async (client, tagId) => {
    const nextTags = toggleClientTag(client.tags, tagId)
    await db.put(STORES.clients, { ...client, tags: nextTags, updatedAt: new Date().toISOString() })
    await refresh()
    toast(nextTags.includes(tagId) ? `Tagged ${tagId}` : `Removed ${tagId}`, 'success')
  }

  const del = (id) => {
    setConfirm({
      title: 'Delete client?',
      message: 'Client moves to the recycle bin (Settings → Backup). Linked invoices keep their data.',
      danger: true,
      confirmLabel: 'Delete',
      action: async () => {
        await softDelete(STORES.clients, id, { reason: 'user-delete' })
        await refresh()
        toast('Client moved to recycle bin', 'success')
        setConfirm(null)
      },
    })
  }

  const startMerge = (drop) => {
    const others = clients.filter((c) => String(c.id) !== String(drop.id))
    if (!others.length) return toast('Need at least one other client to merge into', 'info')
    const defaultKeep = String(others[0].id)
    mergeTargetRef.current = defaultKeep
    setMergeTargetId(defaultKeep)
    setConfirm({
      title: `Merge "${drop.name}" into another client?`,
      message:
        'Invoices, quotes, tickets and payments move to the keep client. Contact fields and tags are combined. The duplicate is removed.',
      danger: true,
      confirmLabel: 'Merge & remove duplicate',
      mergeDropId: drop.id,
      mergeOthers: others,
      action: async () => {
        const keepId = mergeTargetRef.current || mergeTargetId || defaultKeep
        try {
          await mergeClients(keepId, drop.id)
          await refresh()
          toast('Clients merged', 'success')
        } catch (e) {
          toast(e.message || 'Merge failed', 'error')
        }
        setConfirm(null)
      },
    })
  }

  const createPortal = async (c) => {
    setPortalBusyId(c.id)
    try {
      if (!Sync.isLoggedIn?.()) throw new Error('Sign in to cloud under Settings first')
      const data = await Sync.createPortalLink?.(c.id, { days: 90 })
      setLastPortal({ clientId: c.id, url: data?.url, raw: data })
      toast('Portal link ready', 'success')
    } catch (e) {
      toast(e?.message || 'Portal link failed', 'error')
    } finally {
      setPortalBusyId(null)
    }
  }

  const issuePortalLogin = async (c) => {
    setPortalBusyId(c.id)
    try {
      if (!Sync.isLoggedIn?.()) throw new Error('Sign in to cloud under Settings first')
      const email = String(c.email || '').trim().toLowerCase()
      if (!email.includes('@')) throw new Error('Client needs an email for portal login')
      const pinInfo = await Sync.issueClientPortalLogin?.({
        clientId: c.id,
        email,
        name: c.name || email,
        phone: c.phone || '',
      })
      setPortalCreds({ clientId: c.id, ...pinInfo, email })
      toast('Portal login created — save the PIN shown', 'success')
    } catch (e) {
      toast(e?.message || 'Portal login failed', 'error')
    } finally {
      setPortalBusyId(null)
    }
  }

  const rowActions = (c) => [
    { id: 'edit', label: 'Edit', hint: 'Update client details', onClick: () => openEdit(c) },
    { id: 'portal', label: portalBusyId === c.id ? 'Portal…' : 'Magic link', onClick: () => createPortal(c) },
    { id: 'portal-login', label: portalBusyId === c.id ? 'Login…' : 'Portal login', onClick: () => issuePortalLogin(c) },
    {
      id: 'wa',
      label: 'WA statement',
      onClick: () => {
        const msg = buildClientStatement?.(c, { invoices, payments }) || `Statement for ${c.name}`
        openWhatsApp(c.phone, msg)
      },
    },
    {
      id: 'email',
      label: 'Email statement',
      onClick: () => {
        const msg = buildClientStatement?.(c, { invoices, payments }) || `Statement for ${c.name}`
        openEmail(c.email, `Statement — ${company?.name || 'SA Invoice Pro'}`, msg)
      },
    },
    {
      id: 'pdf',
      label: 'PDF statement',
      onClick: async () => {
        try {
          await downloadStatementPdf?.(c, { invoices, payments, company })
          toast('Statement PDF ready', 'success')
        } catch (e) {
          toast(e?.message || 'PDF failed', 'error')
        }
      },
    },
    { id: 'merge', label: 'Merge into…', onClick: () => startMerge(c) },
    { id: 'del', label: 'Delete', danger: true, hint: 'Recycle bin — not archive', onClick: () => del(c.id) },
  ]

  return (
    <PageFade>
      <ActionToolbar
        title="Clients"
        subtitle="Customers, account codes, portal access"
        primary={{
          label: 'Add client',
          onClick: () => {
            setEditingId(null)
            setForm(emptyForm())
            try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch {}
          },
        }}
        secondary={[
          { label: 'Job cards', to: '/tickets' },
          { label: 'Invoices', to: '/invoices' },
        ]}
        menu={[
          { id: 'privacy', label: 'POPIA / Privacy', to: '/privacy', hint: 'Export & subject rights' },
          { id: 'field', label: 'Technician mode', to: '/field', hint: 'On-site job desk' },
        ]}
      />

      <PageInsightsBar page="clients" />

      {portalCreds && (
        <div className="card" style={{ marginBottom: 12, padding: 12 }}>
          <strong>Portal login</strong>
          <div className="muted" style={{ fontSize: 13 }}>Email / user: {portalCreds.email || portalCreds.username}</div>
          <div style={{ fontFamily: 'ui-monospace, monospace' }}>PIN: {portalCreds.pin || portalCreds.temporaryPin || '—'}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setPortalCreds(null)}>Dismiss</button>
          </div>
        </div>
      )}

      <form className="card form-grid client-form" onSubmit={save} style={{ marginBottom: 16 }}>
        <h3 style={{ margin: 0, gridColumn: '1 / -1' }}>{editingId ? 'Edit client' : 'Add client'}</h3>
        <div>
          <label className="label">Name *</label>
          <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </div>
        <div>
          <label className="label">Account code</label>
          <input className="input" value={form.accountCode} onChange={(e) => setForm({ ...form, accountCode: e.target.value.toUpperCase() })} placeholder="Auto e.g. C0001" maxLength={12} />
        </div>
        <div>
          <label className="label">Email</label>
          <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div>
          <label className="label">Phone</label>
          <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div>
          <label className="label">Company</label>
          <input className="input" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
        </div>
        <div>
          <label className="label">Account category</label>
          <select className="select" value={form.accountCategory} onChange={(e) => { const category = CUSTOMER_ACCOUNT_CATEGORIES.find((x) => x.id === e.target.value); setForm({ ...form, accountCategory: e.target.value, paymentTerms: category?.defaultTerms || form.paymentTerms }) }}>
            {CUSTOMER_ACCOUNT_CATEGORIES.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Payment terms</label>
          <select className="select" value={form.paymentTerms} onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })}>
            {CUSTOMER_PAYMENT_TERMS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Credit limit (R)</label>
          <input className="input" type="number" min="0" step="0.01" value={form.creditLimit} onChange={(e) => setForm({ ...form, creditLimit: e.target.value })} placeholder="0.00" />
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <label className="label">Notes</label>
          <input className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="submit" className="btn btn-primary">{editingId ? 'Update client' : 'Add client'}</button>
          {editingId ? <button type="button" className="btn btn-outline" onClick={cancelEdit}>Cancel</button> : null}
        </div>
      </form>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12, alignItems: 'center' }}>
        <SearchInput value={q} onChange={setQ} placeholder="Search clients…" />
        <select className="input" style={{ maxWidth: 200 }} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="all">All account categories</option>
          {CUSTOMER_ACCOUNT_CATEGORIES.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}
        </select>
        <select className="input" style={{ maxWidth: 160 }} value={tagFilter} onChange={(e) => setTagFilter(e.target.value)}>
          <option value="all">All tags</option>
          {CLIENT_TAG_PRESETS.map((t) => (
            <option key={t.id} value={t.id}>{t.label}</option>
          ))}
        </select>
      </div>

      {!filtered.length ? (
        <EmptyState title={clients.length ? 'No matches' : 'No clients yet'} hint="Add a client to invoice and open a portal." />
      ) : (
        <DataTable>
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Outstanding</th>
              <th>Account category</th>
              <th>Payment terms</th>
              <th>Tags</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => {
              const bal = balanceByClient[String(c.id)] || 0
              return (
              <tr key={c.id}>
                <td className="muted" style={{ fontSize: 12, fontFamily: 'ui-monospace, monospace' }}>{c.accountCode || '—'}</td>
                <td><strong>{c.name}</strong>{c.company ? <div className="muted" style={{ fontSize: 12 }}>{c.company}</div> : null}</td>
                <td>{c.email || '—'}</td>
                <td>{c.phone || '—'}</td>
                <td style={{ fontWeight: bal > 0.009 ? 700 : 400, color: bal > 0.009 ? 'var(--danger, #f87171)' : undefined }}>
                  {bal > 0.009 ? formatMoney(bal) : '—'}
                </td>
                <td>{CUSTOMER_ACCOUNT_CATEGORIES.find((x) => x.id === c.accountCategory)?.label || 'Individual'}{Number(c.creditLimit) > 0 ? <div className="muted" style={{ fontSize: 11 }}>Credit limit {formatMoney(c.creditLimit)}</div> : null}</td>
                <td>{c.paymentTerms || 'Due on receipt'}</td>
                <td>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {CLIENT_TAG_PRESETS.slice(0, 4).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ opacity: clientHasTag(c.tags, t.id) ? 1 : 0.45, fontSize: 11 }}
                        onClick={() => cycleTag(c, t.id)}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </td>
                <td><ActionMenu items={rowActions(c)} /></td>
              </tr>
            )})}
          </tbody>
        </DataTable>
      )}

      {lastPortal?.clientId || lastPortal?.url ? (
        <div style={{ marginTop: 16 }}>
          <PortalCard
            client={
              clients.find((x) => String(x.id) === String(lastPortal.clientId)) || {
                id: lastPortal.clientId,
                name: 'Client',
              }
            }
            link={lastPortal}
          />
        </div>
      ) : null}

      {confirm && (
        <ConfirmDialog
          {...confirm}
          onCancel={() => setConfirm(null)}
          onConfirm={() => confirm?.action?.()}
        />
      )}
    </PageFade>
  )
}
