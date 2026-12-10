import React, { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import * as db from '../lib/db'
import { STORES } from '../lib/db'
import { setTicketStatus as transitionTicket } from '../lib/ticketActions'
import { compressImageFile, listTicketPhotos } from '../lib/ticketPhotos'
import { PageFade, EmptyState } from '../components/ui'

const FIELD_STATUSES = ['open', 'in_progress', 'waiting', 'resolved', 'closed']

export default function TechnicianMode() {
  const { tickets, clients, refresh, toast, company } = useApp()
  const [activeId, setActiveId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const camRef = useRef(null)

  const openJobs = useMemo(() => {
    return (tickets || [])
      .filter((t) => !['closed', 'cancelled', 'resolved'].includes(String(t.status || '').toLowerCase()) || String(t.id) === String(activeId))
      .filter((t) => !['draft'].includes(String(t.status || '').toLowerCase()) || t.approvalStatus === 'awaiting_client_approval')
      .sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')))
  }, [tickets, activeId])

  const active = openJobs.find((t) => String(t.id) === String(activeId)) || openJobs[0] || null
  const client = active ? (clients || []).find((c) => String(c.id) === String(active.clientId)) : null
  const photos = active ? listTicketPhotos(active) : []

  const select = (id) => {
    setActiveId(id)
    setNote('')
  }

  const setStatus = async (status) => {
    if (!active) return
    setBusy(true)
    try {
      await transitionTicket(active.id, status)
      await refresh()
      toast(`Job → ${status}`, 'success')
    } catch (e) {
      toast(e?.message || 'Status update failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  const addNote = async () => {
    if (!active || !note.trim()) return
    setBusy(true)
    try {
      const history = Array.isArray(active.statusHistory) ? active.statusHistory : []
      const next = {
        ...active,
        notes: [active.notes, note.trim()].filter(Boolean).join('\n'),
        statusHistory: [...history, { at: new Date().toISOString(), note: note.trim(), source: 'technician' }],
        updatedAt: new Date().toISOString(),
      }
      await db.put(STORES.tickets, next)
      setNote('')
      await refresh()
      toast('Note saved', 'success')
    } catch (e) {
      toast(e?.message || 'Could not save note', 'error')
    } finally {
      setBusy(false)
    }
  }

  const onPhoto = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !active) return
    setBusy(true)
    try {
      const photo = await compressImageFile(file)
      const list = listTicketPhotos(active)
      if (list.length >= 6) throw new Error('Max 6 photos on this job')
      const next = {
        ...active,
        photos: [...list, { ...photo, source: 'technician', at: new Date().toISOString() }],
        updatedAt: new Date().toISOString(),
      }
      await db.put(STORES.tickets, next)
      await refresh()
      toast('Photo attached', 'success')
    } catch (err) {
      toast(err?.message || 'Photo failed', 'error')
    } finally {
      setBusy(false)
    }
  }

  const captureGeo = () => {
    if (!active || !navigator.geolocation) {
      toast('Location not available on this device', 'info')
      return
    }
    setBusy(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const next = {
            ...active,
            fieldLocation: {
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy: pos.coords.accuracy,
              at: new Date().toISOString(),
            },
            updatedAt: new Date().toISOString(),
          }
          await db.put(STORES.tickets, next)
          await refresh()
          toast('Location saved on job', 'success')
        } catch (e) {
          toast(e?.message || 'Could not save location', 'error')
        } finally {
          setBusy(false)
        }
      },
      () => {
        setBusy(false)
        toast('Location permission denied', 'error')
      },
      { enableHighAccuracy: true, timeout: 15000 },
    )
  }

  return (
    <PageFade>
      <div className="page-header" style={{ marginBottom: 12 }}>
        <div>
          <h1 style={{ margin: 0 }}>Technician mode</h1>
          <p className="subtitle" style={{ margin: '4px 0 0' }}>
            Field desk for {company?.name || 'jobs'} — open jobs, photos, status, notes
          </p>
        </div>
        <Link className="btn btn-outline btn-sm" to="/tickets">Full job desk</Link>
      </div>

      {!openJobs.length ? (
        <EmptyState title="No open jobs" hint="Create a job card on the full desk, then return here on site." />
      ) : (
        <div className="tech-field-layout" style={{ display: 'grid', gap: 12 }}>
          <div className="card" style={{ padding: 10, maxHeight: 180, overflow: 'auto' }}>
            <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>Open / active jobs</div>
            {openJobs.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`btn btn-sm ${String(t.id) === String(active?.id) ? 'btn-primary' : 'btn-outline'}`}
                style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: 6 }}
                onClick={() => select(t.id)}
              >
                <strong>{t.title || t.jobType || 'Job'}</strong>
                <span className="muted" style={{ fontSize: 12 }}> · {t.status} · {(clients || []).find((c) => String(c.id) === String(t.clientId))?.name || 'Client'}</span>
              </button>
            ))}
          </div>

          {active && (
            <div className="card form-grid" style={{ padding: 14 }}>
              <h2 style={{ margin: 0, fontSize: 18 }}>{active.title || 'Job card'}</h2>
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                {client?.name || active.contactName || 'Client'}
                {client?.accountCode ? ` · ${client.accountCode}` : ''}
                {client?.phone ? ` · ${client.phone}` : ''}
              </p>
              {active.fieldLocation && (
                <p className="muted" style={{ fontSize: 12 }}>
                  Last GPS: {Number(active.fieldLocation.lat).toFixed(5)}, {Number(active.fieldLocation.lng).toFixed(5)}
                </p>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {FIELD_STATUSES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`btn btn-sm ${active.status === s ? 'btn-primary' : 'btn-outline'}`}
                    disabled={busy}
                    onClick={() => setStatus(s)}
                  >
                    {s.replace('_', ' ')}
                  </button>
                ))}
              </div>

              <div>
                <label className="label">Field note</label>
                <textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What did you find / do?" />
                <button type="button" className="btn btn-primary" style={{ marginTop: 8 }} disabled={busy || !note.trim()} onClick={addNote}>
                  Save note
                </button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button type="button" className="btn btn-outline" disabled={busy} onClick={() => camRef.current?.click()}>
                  Add photo
                </button>
                <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} />
                <button type="button" className="btn btn-outline" disabled={busy} onClick={captureGeo}>
                  Save GPS
                </button>
                {client?.phone && (
                  <a className="btn btn-outline" href={`tel:${client.phone}`}>Call client</a>
                )}
              </div>

              {photos.length > 0 && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {photos.map((p) => (
                    <img key={p.id} src={p.dataUrl} alt="" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 8 }} />
                  ))}
                </div>
              )}

              <Link className="btn btn-ghost btn-sm" to="/tickets">Open in full job desk →</Link>
            </div>
          )}
        </div>
      )}
    </PageFade>
  )
}
