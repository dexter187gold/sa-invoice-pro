import React, { useMemo, useState, useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { PageFade } from '../components/ui'
import { suggestInboundReplies, openWhatsApp } from '../lib/whatsappResponder'
import { toWaNumber } from '../lib/share'
import { sendWhatsAppText, hasCloudCredentials } from '../lib/whatsapp'
import Sync from '../lib/sync'
import * as db from '../lib/db'
import { STORES } from '../lib/db'

function extractPhone(text) {
  if (!text) return ''
  const cleaned = String(text).replace(/[^0-9+]/g, ' ')
  const matches = cleaned.match(/(?:\+?27|0)?[0-9]{9,11}/g) || []
  for (const m of matches) {
    const wa = toWaNumber(m)
    if (wa && wa.length >= 11) return wa
  }
  return ''
}

export default function Inbox() {
  const { clients = [], tickets = [], company, toast, refresh } = useApp()
  const [message, setMessage] = useState('')
  const [clientId, setClientId] = useState('')
  const [jobId, setJobId] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [busy, setBusy] = useState(false)
  const [cloudOk, setCloudOk] = useState(false)

  const client = useMemo(
    () => clients.find((c) => c.id === clientId) || null,
    [clients, clientId],
  )

  const job = useMemo(
    () => tickets.find((t) => t.id === jobId) || null,
    [tickets, jobId],
  )

  const phone = client?.phone || client?.mobile || ''

  useEffect(() => {
    hasCloudCredentials().then(setCloudOk).catch(() => setCloudOk(false))
  }, [])

  // Auto-match client from phone number in the pasted message
  useEffect(() => {
    if (clientId || !message.trim()) return
    const detected = extractPhone(message)
    if (!detected) return
    const match = clients.find((c) => {
      const p = toWaNumber(c.phone || c.mobile || '')
      return p && p === detected
    })
    if (match) {
      setClientId(match.id)
      toast?.(`Matched client from message: ${match.name || match.fullName || 'client'}`, 'info')
    }
  }, [message, clients, clientId, toast])

  const generatePatterns = () => {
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
        job,
      })
      setSuggestions(replies)
      toast?.(`${replies.length} pattern suggestion${replies.length === 1 ? '' : 's'} ready`, 'success')
    } catch (e) {
      toast?.(e?.message || 'Could not generate suggestions', 'error')
    } finally {
      setBusy(false)
    }
  }

  const generateAI = async () => {
    if (!message.trim()) {
      toast?.('Paste a client message first', 'info')
      return
    }
    if (!Sync.isLoggedIn()) {
      toast?.('Sign in to cloud for AI Smart Suggest. Using patterns instead.', 'info')
      generatePatterns()
      return
    }
    setBusy(true)
    try {
      const name = client?.name || client?.fullName || 'there'
      const shop = company?.name || 'our workshop'
      const device = job?.devices || job?.title || job?.device || 'device'
      const status = job?.status ? String(job.status).replace(/_/g, ' ') : ''
      const prompt = `You are the desk assistant for ${shop}, a South African phone / IT repair workshop. Generate ONE short, practical WhatsApp reply to this client message. ZA tone: friendly, clear, no fluff. Use *bold* for key points. End with a clear next step. Prefer English; include a short Afrikaans version only if the inbound message is clearly Afrikaans.\n\nClient: ${name}\nDevice/job: ${device}${status ? ` (status: ${status})` : ''}\n\nInbound message:\n${message}\n\nReply in this format:\nEN:\n[your English reply]\n\nAF:\n[optional Afrikaans if relevant, else leave blank]`

      const result = await Sync.askAssistant([{ role: 'user', content: prompt }])
      const aiText = result?.answer || ''
      const patterns = suggestInboundReplies({
        message,
        client: client || {},
        company: company || {},
        job,
      })

      const aiReply = {
        label: 'AI Smart Suggest',
        priority: 110,
        text: aiText.split(/\nAF:/i)[0]?.replace(/^EN:\s*/i, '').trim() || aiText,
        af: (aiText.match(/AF:\s*([\s\S]*)/i) || [])[1]?.trim() || '',
        isAI: true,
      }

      setSuggestions([aiReply, ...patterns])
      toast?.('AI reply + patterns ready', 'success')
    } catch (e) {
      toast?.(e?.message || 'AI unavailable — falling back to patterns', 'info')
      generatePatterns()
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

  const sendCloud = async (text) => {
    const to = phone || extractPhone(message)
    if (!to) return toast?.('No phone number — select client or include one in the message', 'error')
    if (!text) return toast?.('Empty reply', 'error')
    setBusy(true)
    try {
      const r = await sendWhatsAppText(to, text)
      toast?.(
        r.mode === 'cloud' || r.mode === 'cloud-proxy'
          ? 'Sent via WhatsApp Cloud API'
          : r.note || 'Opened WhatsApp (Cloud not configured or fallback)',
        r.mode === 'cloud' || r.mode === 'cloud-proxy' ? 'success' : 'info',
      )
    } catch (e) {
      toast?.(e?.message || 'Send failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  const createJobFromMessage = async () => {
    if (!message.trim()) {
      toast?.('Paste a client message first', 'info')
      return
    }
    setBusy(true)
    try {
      const short = message.trim().replace(/\s+/g, ' ').slice(0, 72)
      const title = short.length < message.trim().length ? `${short}…` : short || 'WhatsApp enquiry'
      const payload = {
        title,
        clientId: client?.id || '',
        status: 'open',
        priority: 'normal',
        notes: `From WhatsApp Inbox:\n\n${message.trim()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        statusHistory: [{ status: 'open', at: new Date().toISOString(), note: 'Created from WhatsApp message' }],
      }
      const added = await db.add(STORES.tickets, payload)
      await refresh?.()
      toast?.('Job card created from message', 'success')
      if (added?.id) setJobId(added.id)
    } catch (e) {
      toast?.(e?.message || 'Could not create job', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <PageFade>
      <div className="page-header">
        <div>
          <h1>WhatsApp inbox</h1>
          <p className="subtitle">
            Paste inbound client message · AI Smart Suggest (cloud) or keyword patterns (EN + AF) · send via Cloud API or open wa.me · create job card
          </p>
        </div>
      </div>

      <div className="card form-grid" style={{ marginBottom: 12 }}>
        <label className="stack" style={{ gap: 4 }}>
          <span className="muted" style={{ fontSize: 12 }}>Client (optional — fills name & phone; auto-matches from message phone when possible)</span>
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
          <span className="muted" style={{ fontSize: 12 }}>Job / ticket (optional — better context)</span>
          <select className="input" value={jobId} onChange={(e) => setJobId(e.target.value)}>
            <option value="">No job selected</option>
            {tickets.map((t) => (
              <option key={t.id} value={t.id}>
                {t.number || t.title || t.id} {t.status ? `· ${t.status}` : ''}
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
          <button type="button" className="btn btn-primary" disabled={busy} onClick={generateAI}>
            {busy ? 'Generating…' : 'Smart Suggest (AI)'}
          </button>
          <button type="button" className="btn btn-outline" disabled={busy} onClick={generatePatterns}>
            Patterns only
          </button>
          <button type="button" className="btn btn-outline" disabled={busy || !message.trim()} onClick={createJobFromMessage}>
            Create job from message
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
        <div className="muted" style={{ fontSize: 12 }}>
          Cloud API: {cloudOk ? 'credentials ready — Send Cloud available' : 'not configured (wa.me fallback)'}.
          {!Sync.isLoggedIn() && ' Sign in for AI replies. Patterns work offline.'}
        </div>
      </div>

      {suggestions.length > 0 && (
        <div>
          <h3 style={{ margin: '0 0 8px' }}>Suggestions</h3>
          {suggestions.map((s, i) => (
            <div key={i} className="card" style={{ marginBottom: 10, padding: 14, borderLeft: s.isAI ? '4px solid var(--accent)' : undefined }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <strong>{s.label}{s.isAI ? ' · cloud' : ''}</strong>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {phone && (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={busy}
                        onClick={() => sendCloud(s.text)}
                      >
                        Send Cloud
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openWhatsApp(phone, s.text)}
                      >
                        Open wa.me
                      </button>
                    </>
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
          Paste a message and hit Smart Suggest. AI (when signed in) produces a polished desk reply; patterns cover water damage, FRP, screens, batteries, data recovery, software, warranty, quotes, payments, collections, hours, invoice queries, parts ETA, and more. Best match first. Phone numbers in the message can auto-select a client. Send Cloud uses Meta Cloud API when configured. Create job turns the message into an open job card.
        </div>
      )}
    </PageFade>
  )
}
