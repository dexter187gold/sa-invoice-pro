import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sync } from '../lib/sync'
import { PageFade } from '../components/ui'
import { useApp } from '../context/AppContext'

export default function PortalAdmin() {
  const { clients = [] } = useApp()
  const [state, setState] = useState('loading')
  const [accounts, setAccounts] = useState([])
  const [portalLinks, setPortalLinks] = useState([])
  const [linkSearch, setLinkSearch] = useState('')
  const [busyLink, setBusyLink] = useState('')
  const [newLinkClientId, setNewLinkClientId] = useState('')
  const [newLinkDays, setNewLinkDays] = useState('90')
  const [creatingLink, setCreatingLink] = useState(false)
  const [busyEmail, setBusyEmail] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [newPin, setNewPin] = useState(null)
  const [selectedThread, setSelectedThread] = useState('')
  const [threads, setThreads] = useState({})
  const [draft, setDraft] = useState('')
  const [threadBusy, setThreadBusy] = useState(false)

  async function load() {
    setError('')
    try {
      // The server scopes this list to the authenticated workspace owner ID.
      // Do not rely on a possibly stale local team-role cache to hide Enterprise features.
      const [data, links] = await Promise.all([Sync.listClientPortalAccounts(), Sync.listPortalLinks()])
      setAccounts(Array.isArray(data.accounts) ? data.accounts : [])
      setPortalLinks(Array.isArray(links.portals) ? links.portals : [])
      setState('ready')
    } catch (e) {
      setError(e?.message || 'Could not load client portal accounts')
      setState('error')
    }
  }

  useEffect(() => {
    load()
    const timer = setInterval(load, 30000)
    return () => clearInterval(timer)
  }, [])

  async function openThread(email) {
    setSelectedThread(email); setThreadBusy(true); setError('')
    try { const data = await Sync.getClientPortalMessages(email); setThreads((rows) => ({ ...rows, [email]: data.messages || [] })) }
    catch (e) { setError(e?.message || 'Could not load customer conversation') }
    finally { setThreadBusy(false) }
  }
  async function sendReply() {
    const message = draft.trim()
    if (!selectedThread || !message) return
    setThreadBusy(true); setError('')
    try { await Sync.replyToClientPortalMessage(selectedThread, message); setDraft(''); await openThread(selectedThread); setNotice('Reply sent to ' + selectedThread) }
    catch (e) { setError(e?.message || 'Could not send reply') }
    finally { setThreadBusy(false) }
  }
  async function toggle(acc) {
    setBusyEmail(acc.email); setError(''); setNotice(''); setNewPin(null)
    try {
      const data = await Sync.setClientPortalAccountActive(acc.email, !acc.active)
      setAccounts((rows) => rows.map((r) => r.email === acc.email ? { ...r, active: data.account.active, updatedAt: data.account.updatedAt } : r))
      setNotice(acc.active ? 'Portal access disabled.' : 'Portal access enabled.')
    } catch (e) { setError(e?.message || 'Could not update portal access') }
    finally { setBusyEmail('') }
  }

  async function resetPin(acc) {
    if (!window.confirm('Generate a new PIN for ' + acc.email + '? The old PIN will stop working.')) return
    setBusyEmail(acc.email); setError(''); setNotice(''); setNewPin(null)
    try {
      const data = await Sync.resetClientPortalPin(acc.email)
      setNewPin({ email: acc.email, pin: data.pin })
      setNotice('New PIN generated. Share it with the client through a trusted channel; it is shown only here.')
    } catch (e) { setError(e?.message || 'Could not reset client PIN') }
    finally { setBusyEmail('') }
  }

  async function createPortalInvite() {
    const client = clients.find((row) => String(row.id) === String(newLinkClientId))
    if (!client) return setError('Choose a customer before creating an invitation.')
    setCreatingLink(true); setError(''); setNotice('')
    try {
      await Sync.createPortalLink(client.id, { days: Number(newLinkDays) || 90 })
      await load()
      setNotice(client.email ? 'Customer-specific registration invitation created.' : 'Invitation created. Add an email address to the customer record before they can self-register.')
      setNewLinkClientId('')
    } catch (e) { setError(e?.message || 'Could not create customer invitation') }
    finally { setCreatingLink(false) }
  }

  async function copyInvite(link) {
    const url = link.inviteUrl || link.url || ''
    if (!url) return setError('No invitation URL is available for this link.')
    try {
      await navigator.clipboard.writeText(url)
      setNotice('Customer invitation link copied.')
    } catch {
      setNotice('Clipboard unavailable. Open the link and copy its address manually.')
    }
  }

  async function extendInvite(link) {
    setBusyLink(link.token); setError(''); setNotice('')
    try {
      const result = await Sync.extendPortalLink(link.token, 30)
      setPortalLinks((rows) => rows.map((row) => row.token === link.token ? { ...row, expires: result.expires, expired: false } : row))
      setNotice('Invitation extended by 30 days.')
    } catch (e) { setError(e?.message || 'Could not extend invitation') }
    finally { setBusyLink('') }
  }

  async function revokeInvite(link) {
    const customer = link.clientName || link.clientEmail || 'this customer'
    if (!window.confirm(`Revoke the magic link for ${customer}? Anyone using this invitation will lose access. Existing portal accounts are not deleted.`)) return
    setBusyLink(link.token); setError(''); setNotice('')
    try {
      await Sync.revokePortalLink(link.token)
      setPortalLinks((rows) => rows.filter((row) => row.token !== link.token))
      setNotice("Magic link revoked. The customer's existing login account remains unchanged.")
    } catch (e) { setError(e?.message || 'Could not revoke invitation') }
    finally { setBusyLink('') }
  }

  return <PageFade>
    <div className="page-header"><div><h1>Client portal administration</h1><p className="subtitle">Manage portal access for clients in your verified workspace.</p></div><button className="btn btn-outline" onClick={load}>Refresh</button></div>
    <p><Link to="/clients">← Back to clients</Link></p>
    {state === 'loading' && <div className="card">Verifying owner access and loading accounts…</div>}
    {state === 'denied' && <div className="card"><h2>Owner access required</h2><p>The server did not return portal accounts for this signed-in workspace. Check that you are signed into the Enterprise workspace owner account.</p><Link className="btn" to="/owner-recovery">Owner recovery</Link></div>}
    {state === 'error' && <div className="card" role="alert">{error}</div>}
    {error && state !== 'error' && <div className="card" role="alert">{error}</div>}
    {notice && <div className="card" role="status">{notice}</div>}
    <section className="card" style={{ marginTop: 14 }}>
      <div className="page-header" style={{ marginBottom: 10 }}>
        <div><h2 style={{ margin: 0 }}>Magic portal links</h2><p className="muted" style={{ margin: '5px 0 0' }}>Manage customer-specific invitations sent from Clients, invoices and WhatsApp chase. Customers can register using the email address saved on their customer record.</p></div>
        <span className="badge">{portalLinks.length} links</span>
      </div>
      <div className="portal-link-create" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12, alignItems: 'center' }}>
        <select className="input" value={newLinkClientId} onChange={(e) => setNewLinkClientId(e.target.value)} aria-label="Choose customer" style={{ flex: '2 1 220px' }}>
          <option value="">Choose customer to invite…</option>
          {clients.filter((client) => client?.id != null).map((client) => <option key={client.id} value={String(client.id)}>{client.name || client.company || client.email || 'Customer'}{client.email ? ' · ' + client.email : ' · email needed for registration'}</option>)}
        </select>
        <select className="input" value={newLinkDays} onChange={(e) => setNewLinkDays(e.target.value)} aria-label="Invitation validity" style={{ flex: '1 1 130px' }}>
          <option value="30">30 days</option><option value="90">90 days</option><option value="180">180 days</option><option value="365">365 days</option>
        </select>
        <button type="button" className="btn btn-primary" disabled={creatingLink || !newLinkClientId} onClick={createPortalInvite}>{creatingLink ? 'Creating…' : 'Create customer invitation'}</button>
      </div>
      <p className="muted" style={{ fontSize: 12, margin: '6px 0 0' }}>A customer must use the email saved on their customer record to create their own portal PIN. The invitation is tied to one customer and this workspace.</p>
      <input className="input" value={linkSearch} onChange={(e) => setLinkSearch(e.target.value)} placeholder="Search customer, email or token…" aria-label="Search portal links" />
      {portalLinks.length ? (
        <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
          {portalLinks.filter((item) => [item.clientName, item.clientEmail, item.token].join(' ').toLowerCase().includes(linkSearch.toLowerCase())).map((item) => {
            const expired = item.expired || (item.expires && new Date(item.expires).getTime() <= Date.now())
            const url = item.inviteUrl || item.url
            return <article className="card" key={item.token} style={{ padding: 12, margin: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ minWidth: 0 }}>
                  <strong>{item.clientName || 'Customer portal'}</strong>
                  <div className="muted" style={{ fontSize: 12, overflowWrap: 'anywhere' }}>{item.clientEmail || 'No email on customer record'} · Client ID {item.clientId || '—'}</div>
                  <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>Created {item.createdAt ? new Date(item.createdAt).toLocaleString() : '—'} · Expires {item.expires ? new Date(item.expires).toLocaleString() : 'Never'} · {item.publishedAttachmentCount || 0} shared files</div>
                  <div style={{ marginTop: 5 }}><span className="badge">{expired ? 'Expired' : 'Active invitation'}</span></div>
                </div>
              </div>
              <input className="input" readOnly value={url || ''} onFocus={(e) => e.target.select()} style={{ marginTop: 10, fontSize: 12 }} aria-label="Customer invitation URL" />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 9 }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => copyInvite(item)}>Copy invitation</button>
                {url && <a className="btn btn-outline btn-sm" href={url} target="_blank" rel="noreferrer">Open</a>}
                <button type="button" className="btn btn-outline btn-sm" disabled={!!busyLink} onClick={() => extendInvite(item)}>{busyLink === item.token ? 'Updating…' : 'Extend 30 days'}</button>
                <button type="button" className="btn btn-danger btn-sm" disabled={!!busyLink} onClick={() => revokeInvite(item)}>Revoke link</button>
              </div>
            </article>
          })}
        </div>
      ) : <p className="muted" style={{ marginBottom: 0 }}>No magic links yet. Create one from a customer profile or send a customer-specific invitation from WhatsApp chase.</p>}
    </section>
    <section className="card" style={{ marginTop: 14 }}>
      <h2 style={{ marginTop: 0 }}>Registered customer accounts</h2>
      <p className="muted" style={{ marginTop: -4 }}>Login accounts created by your business or registered by customers through an invitation.</p>
    </section>
    {newPin && <div className="card"><strong>Replacement PIN for {newPin.email}</strong><p style={{ fontSize: 24, fontWeight: 800, letterSpacing: 3 }}>{newPin.pin}</p><button className="btn btn-outline" onClick={() => navigator.clipboard?.writeText(newPin.email + '\\nPIN: ' + newPin.pin).then(() => setNotice('PIN copied. Share it through a trusted channel.')).catch(() => setError('Clipboard unavailable; select and copy the PIN manually.'))}>Copy login details</button><button className="btn btn-outline" style={{ marginLeft: 8 }} onClick={() => setNewPin(null)}>Hide PIN</button></div>}
    {state === 'ready' && (accounts.length ? accounts.map((acc) => <div className="card" key={acc.email}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, alignItems: 'start' }}>
        <div><strong>{acc.name || acc.email}</strong><div className="muted">{acc.email}</div><div className="muted" style={{ fontSize: 12 }}>Client ID: {acc.clientId || '—'} · Last login: {acc.lastLoginAt ? new Date(acc.lastLoginAt).toLocaleString() : 'Never'}</div><div className="muted" style={{ fontSize: 12 }}>{acc.counts?.invoices || 0} invoices · {acc.counts?.quotes || 0} quotes · {acc.counts?.tickets || 0} jobs · {acc.counts?.payments || 0} payments</div>
        <div className="muted" style={{ fontSize: 12, marginTop: 5 }}><span style={{ color: acc.clientOnline ? '#16a34a' : '#94a3b8' }}>● Customer {acc.clientOnline ? 'online' : 'offline'}</span> · <span style={{ color: acc.businessOnline ? '#16a34a' : '#94a3b8' }}>● Business {acc.businessOnline ? 'online' : 'offline'}</span>{acc.unreadMessages ? ' · ' + acc.unreadMessages + ' unread message(s)' : ''}</div>
        {acc.lastMessage && <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>Latest: {acc.lastMessage.sender === 'client' ? 'Customer: ' : 'Business: '}{String(acc.lastMessage.message || '').slice(0, 110)}</div>}</div>
        <span className="badge">{acc.active ? 'Active' : 'Disabled'}</span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        <button className="btn btn-outline" disabled={!!busyEmail} onClick={() => toggle(acc)}>{busyEmail === acc.email ? 'Saving…' : acc.active ? 'Disable portal access' : 'Enable portal access'}</button>
        <button className="btn btn-outline" disabled={!!busyEmail || !acc.active} onClick={() => resetPin(acc)}>Reset client PIN</button>
        <button className="btn btn-outline" disabled={!acc.active || threadBusy} onClick={() => openThread(acc.email)}>{selectedThread === acc.email ? "Refresh conversation" : "Open conversation"}</button>
      </div>
    </div>) : <div className="card">No client portal logins have been issued for this workspace yet. Open Clients and choose Portal login for a client.</div>)}
    {selectedThread && <div className="card" style={{ marginTop: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}><div><h2 style={{ margin: 0 }}>Customer conversation</h2><p className="muted">{selectedThread}</p></div><button className="btn btn-outline" onClick={() => openThread(selectedThread)} disabled={threadBusy}>Refresh messages</button></div>
      <div style={{ maxHeight: 420, overflowY: "auto", padding: 8, border: "1px solid var(--border, #ddd)", borderRadius: 10 }}>
        {(threads[selectedThread] || []).length ? (threads[selectedThread] || []).map((m) => <div key={m.id} style={{ padding: 10, margin: "8px 0", borderRadius: 10, background: m.sender === "business" ? "rgba(20,184,166,.12)" : "rgba(148,163,184,.12)", marginLeft: m.sender === "business" ? "12%" : 0, marginRight: m.sender === "client" ? "12%" : 0 }}><strong>{m.sender === "business" ? "Your business" : (m.senderName || "Customer")}</strong><div style={{ whiteSpace: "pre-wrap", marginTop: 4 }}>{m.message}</div><div className="muted" style={{ fontSize: 11 }}>{new Date(m.createdAt).toLocaleString()}</div></div>) : <p className="muted">No messages yet. This conversation will appear here when the customer contacts you.</p>}
      </div>
      <label className="label" htmlFor="portal-reply">Reply to customer</label><textarea id="portal-reply" className="input" rows={3} maxLength={4000} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Type a clear reply…" />
      <div style={{ display: "flex", gap: 8, marginTop: 8 }}><button className="btn btn-primary" disabled={threadBusy || !draft.trim()} onClick={sendReply}>{threadBusy ? "Sending…" : "Send reply"}</button><button className="btn btn-outline" onClick={() => { setSelectedThread(""); setDraft("") }}>Close conversation</button></div>
    </div>}
    <p className="muted" style={{ fontSize: 12 }}>Security: account listing is tenant-scoped by the sync server. PIN hashes and client financial snapshots are never returned to this console. A reset PIN is shown once after an explicit owner action.</p>
  </PageFade>
}
