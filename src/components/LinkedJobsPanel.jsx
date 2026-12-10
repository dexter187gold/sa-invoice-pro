import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { matchTicketsToInvoice, jobReference, invoiceReference } from '../lib/jobCardApproval'
import { ticketLabel } from '../lib/statusLabels'

/**
 * Shows account-code invoice ref + jobs matched to this client/invoice.
 * onLink(ticketId) sets the invoice's linked job.
 */
export default function LinkedJobsPanel({
  invoice,
  client,
  tickets = [],
  ticketId,
  onLink,
  invNumber,
}) {
  const matched = useMemo(
    () => matchTicketsToInvoice(tickets, { ...(invoice || {}), clientId: client?.id || invoice?.clientId }),
    [tickets, invoice, client],
  )
  const ref = invoiceReference({ number: invNumber || invoice?.number, id: invoice?.id }, client)

  return (
    <div className="card" style={{ padding: 12, marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'baseline' }}>
        <strong>References & linked jobs</strong>
        <span className="muted" style={{ fontFamily: 'ui-monospace, monospace', fontSize: 13 }}>{ref}</span>
      </div>
      <p className="muted" style={{ fontSize: 12, margin: '6px 0 10px' }}>
        Matching open jobs for this client. Link one to keep history when the invoice is saved.
      </p>
      {!client?.id && !invoice?.clientId ? (
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>Select a client to see matching job cards.</p>
      ) : !matched.length ? (
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>No open matching jobs. Create a job card or bill from the job desk (Snipe).</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {matched.slice(0, 12).map((t) => {
            const linked = String(ticketId || '') === String(t.id)
            return (
              <div
                key={t.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 8,
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  padding: '8px 10px',
                  borderRadius: 10,
                  border: linked ? '1px solid var(--primary, #3b82f6)' : '1px solid var(--border, rgba(148,163,184,.25))',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{t.title || 'Job'}</div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {jobReference(t, client)} · {ticketLabel(t.status)} · {t.priority || 'normal'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <Link className="btn btn-ghost btn-sm" to="/tickets">Jobs</Link>
                  <button
                    type="button"
                    className={`btn btn-sm ${linked ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => onLink?.(linked ? '' : t.id)}
                  >
                    {linked ? 'Linked' : 'Link'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
      {ticketId ? (
        <p className="muted" style={{ fontSize: 12, margin: '10px 0 0' }}>
          Linked job id: <code>{ticketId}</code>
        </p>
      ) : null}
    </div>
  )
}
