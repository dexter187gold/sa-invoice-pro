import React, { useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import {
  POPIA_OPERATOR_CHECKLIST,
  loadRetentionPolicy,
  saveRetentionPolicy,
  loadOperatorNotice,
  saveOperatorNotice,
  popiaNoticeText,
  recordConsent,
} from '../lib/popia'
import { downloadPopiaExport, eraseClientSubject } from '../lib/popiaExport'
import { PageFade } from '../components/ui'

export default function Privacy() {
  const { clients, company, toast, refresh } = useApp()
  const [retention, setRetention] = useState(() => loadRetentionPolicy())
  const [ops, setOps] = useState(() => loadOperatorNotice())
  const [clientId, setClientId] = useState('')
  const [busy, setBusy] = useState(false)

  const notice = useMemo(() => popiaNoticeText(company), [company])

  const saveRet = () => {
    saveRetentionPolicy(retention)
    toast('Retention policy saved on this device', 'success')
  }

  const toggleCheck = (id) => {
    const checks = { ...(ops.checks || {}), [id]: !ops.checks?.[id] }
    const next = saveOperatorNotice({ ...ops, checks })
    setOps(next)
  }

  return (
    <PageFade>
      <div className="page-header">
        <div>
          <h1>Privacy & POPIA</h1>
          <p className="subtitle">Local tools for access, consent, retention, and operator discipline — not legal advice</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16, padding: 14 }}>
        <h3 style={{ marginTop: 0 }}>Data subject notice (template)</h3>
        <p style={{ fontSize: 14, lineHeight: 1.5 }}>{notice}</p>
      </div>

      <div className="card form-grid" style={{ marginBottom: 16, padding: 14 }}>
        <h3 style={{ marginTop: 0 }}>Access / portability export</h3>
        <p className="muted" style={{ fontSize: 13 }}>Download a JSON package of personal data held in this workspace.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <select className="input" style={{ maxWidth: 280 }} value={clientId} onChange={(e) => setClientId(e.target.value)}>
            <option value="">Entire workspace</option>
            {(clients || []).map((c) => (
              <option key={c.id} value={c.id}>{c.accountCode ? `${c.accountCode} · ` : ''}{c.name}</option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              try {
                await downloadPopiaExport(clientId ? { clientId } : {})
                toast('POPIA export downloaded', 'success')
              } catch (e) {
                toast(e?.message || 'Export failed', 'error')
              } finally {
                setBusy(false)
              }
            }}
          >
            Download export
          </button>
        </div>
      </div>

      <div className="card form-grid" style={{ marginBottom: 16, padding: 14 }}>
        <h3 style={{ marginTop: 0 }}>Erase / anonymise client</h3>
        <p className="muted" style={{ fontSize: 13 }}>
          Anonymise replaces name/contact with redacted values so historical invoices can keep a client link for tax records.
          Soft-delete moves the client to the recycle bin.
        </p>
        <select className="input" style={{ maxWidth: 280 }} value={clientId} onChange={(e) => setClientId(e.target.value)}>
          <option value="">Select client…</option>
          {(clients || []).map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline"
            disabled={busy || !clientId}
            onClick={async () => {
              if (!window.confirm('Anonymise this client contact fields?')) return
              setBusy(true)
              try {
                await eraseClientSubject(clientId, { anonymize: true })
                await refresh()
                toast('Client anonymised', 'success')
              } catch (e) {
                toast(e?.message || 'Failed', 'error')
              } finally {
                setBusy(false)
              }
            }}
          >
            Anonymise contact
          </button>
          <button
            type="button"
            className="btn btn-outline"
            disabled={busy || !clientId}
            onClick={async () => {
              if (!window.confirm('Soft-delete client (recycle bin)?')) return
              setBusy(true)
              try {
                await eraseClientSubject(clientId, { anonymize: false })
                await refresh()
                toast('Client moved to recycle bin', 'success')
              } catch (e) {
                toast(e?.message || 'Failed', 'error')
              } finally {
                setBusy(false)
              }
            }}
          >
            Soft-delete client
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!clientId}
            onClick={() => {
              recordConsent({ clientId, type: 'processing', note: 'Operator logged processing purpose' })
              toast('Consent note logged', 'success')
            }}
          >
            Log processing consent
          </button>
        </div>
      </div>

      <div className="card form-grid" style={{ marginBottom: 16, padding: 14 }}>
        <h3 style={{ marginTop: 0 }}>Retention policy (device)</h3>
        <label className="label">Clients (months)</label>
        <input className="input" type="number" min={12} value={retention.clientsMonths} onChange={(e) => setRetention({ ...retention, clientsMonths: Number(e.target.value) })} />
        <label className="label">Invoices (months)</label>
        <input className="input" type="number" min={12} value={retention.invoicesMonths} onChange={(e) => setRetention({ ...retention, invoicesMonths: Number(e.target.value) })} />
        <label className="label">Job cards (months)</label>
        <input className="input" type="number" min={6} value={retention.ticketsMonths} onChange={(e) => setRetention({ ...retention, ticketsMonths: Number(e.target.value) })} />
        <button type="button" className="btn btn-primary" onClick={saveRet}>Save retention</button>
      </div>

      <div className="card" style={{ padding: 14 }}>
        <h3 style={{ marginTop: 0 }}>Operator checklist</h3>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {POPIA_OPERATOR_CHECKLIST.map((item) => (
            <li key={item.id} style={{ marginBottom: 8 }}>
              <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', cursor: 'pointer' }}>
                <input type="checkbox" checked={!!ops.checks?.[item.id]} onChange={() => toggleCheck(item.id)} />
                <span style={{ fontSize: 14 }}>{item.label}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>
    </PageFade>
  )
}
