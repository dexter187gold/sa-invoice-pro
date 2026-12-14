import React, { useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import { PageFade } from '../components/ui'
import { suggestInboundReplies, openWhatsApp } from '../lib/whatsappResponder'
import { toWaNumber } from '../lib/share'

export default function Inbox() {
  const { clients = [], company, toast } = useApp()
  const [message, setMessage] = useState('')
  const [clientId, setClientId] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [busy, setBusy] = useState(false)

  const client = useMemo(
    () => clients.find((c) => c.id === clientId) || null,
    [clients, clientId],
  )

  const phone = client?.phone || client?.mobile || ''

  const generate = () => {
    if (!message.trim()) {
      toast?.('Paste a client message first', 'info')
      return
    }
    setBusy(true)
    try {
      const replies = suggestInboundReplies({
        message,
        client: client || {},
        company: company || {},
      })
      setSuggestions(replies)
      toast?.(`${replies.length} suggestion${replies.length === 1 ? '' : 's'} ready`, 'success')
    } catch (e) {
      toast?.(e?.message || 'Could not generate suggestions', 'error')
    } finally {
      setBusy(false)
    }
  }

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      toast?.('Copied', 'success')
    } catch {
      toast?.('Copy failed', 'info')
    }
  }

  return (
    <PageFade>
      <div className="page-header">
        <div>
          <h1>WhatsApp inbox</h1>
          <p className="subtitle">
            Paste an inbound client message · get ranked ZA-tone suggestions (EN + AF) · open wa.me pre-filled
          </p>
        </div>
      </div>

      <div className="card form-grid" style={{ marginBottom: 12 }}>
        <label className="stack" style={{ gap: 4 }}>
          <span className="muted" style={{ fontSize: 12 }}>Client (optional — fills name & phone)</span>
          <select className="input" value={clientId} onChange={(e) => setClientId(e.target.value)}>
            <option value="">No client selected</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name || c.fullName || 'Unnamed'} {c.phone ? `· ${toWaNumber(c.phone)}` : ''}
              </option>
            ))}
          </select>
        </label>

        <label className="stack" style={{ gap: 4 }}>
          <span className="muted" style={{ fontSize: 12 }}>Inbound message</span>
          <textarea
            className="input"
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Paste the WhatsApp message from the client here…"
            style={{ fontFamily: 'inherit', resize: 'vertical' }}
          />
        </label>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={generate}>
            {busy ? 'Generating…' : 'Suggest replies'}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              setMessage('')
              setSuggestions([])
            }}
          >
            Clear
          </button>
        </div>
      </div>

      {suggestions.length > 0 && (
        <div>
          <h3 style={{ margin: '0 0 8px' }}>Suggestions</h3>
          {suggestions.map((s, i) => (
            <div key={i} className="card" style={{ marginBottom: 10, padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <strong>{s.label}</strong>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {phone && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => openWhatsApp(phone, s.text)}
                    >
                      Open WhatsApp
                    </button>
                  )}
                  {s.af && phone && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => openWhatsApp(phone, s.af)}
                    >
                      Open AF
                    </button>
                  )}
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => copyText(s.text)}>
                    Copy EN
                  </button>
                  {s.af && (
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => copyText(s.af)}>
                      Copy AF
                    </button>
                  )}
                </div>
              </div>
              <pre
                style={{
                  margin: '10px 0 0',
                  padding: 10,
                  background: 'var(--surface-2, #0f172a0d)',
                  borderRadius: 8,
                  whiteSpace: 'pre-wrap',
                  fontSize: 13,
                  fontFamily: 'inherit',
                }}
              >
                {s.text}
              </pre>
              {s.af && (
                <pre
                  style={{
                    margin: '8px 0 0',
                    padding: 10,
                    background: 'var(--surface-2, #0f172a0d)',
                    borderRadius: 8,
                    whiteSpace: 'pre-wrap',
                    fontSize: 13,
                    fontFamily: 'inherit',
                    opacity: 0.85,
                  }}
                >
                  {s.af}
                </pre>
              )}
            </div>
          ))}
        </div>
      )}

      {!suggestions.length && (
        <div className="card muted" style={{ fontSize: 13 }}>
          Paste a message and hit Suggest. Patterns cover water damage, FRP, screens, batteries, quotes, payments, collections, hours, and more. Best match appears first.
        </div>
      )}
    </PageFade>
  )
}
