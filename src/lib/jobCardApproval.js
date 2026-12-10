/**
 * Client portal job-card approval workflow.
 * draft + awaiting_client_approval → open (approved) | stays draft (rejected)
 */
import * as db from './db.js'
import { STORES } from './db.js'

export const JOB_APPROVAL = {
  DRAFT: 'draft',
  AWAITING: 'awaiting_client_approval',
  APPROVED: 'approved',
  REJECTED: 'rejected',
}

export function needsClientApproval(ticket) {
  return ticket?.status === 'draft' || ticket?.approvalStatus === JOB_APPROVAL.AWAITING
}

export async function requestClientApproval(ticketId) {
  const t = await db.get(STORES.tickets, ticketId)
  if (!t) throw new Error('Job card not found')
  const next = {
    ...t,
    status: 'draft',
    approvalStatus: JOB_APPROVAL.AWAITING,
    approvalRequestedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  await db.put(STORES.tickets, next)
  return next
}

export async function applyClientApproval(ticketId, decision, { note = '' } = {}) {
  const t = await db.get(STORES.tickets, ticketId)
  if (!t) throw new Error('Job card not found')
  const approved = decision === 'approve' || decision === JOB_APPROVAL.APPROVED
  const next = {
    ...t,
    approvalStatus: approved ? JOB_APPROVAL.APPROVED : JOB_APPROVAL.REJECTED,
    approvalNote: note || '',
    approvalDecidedAt: new Date().toISOString(),
    status: approved ? 'open' : 'draft',
    updatedAt: new Date().toISOString(),
  }
  await db.put(STORES.tickets, next)
  return next
}

export function jobReference(ticket, client) {
  const code = (client?.accountCode || ticket?.accountCode || 'JOB').toString().toUpperCase()
  const seq = String(ticket?.jobSeq || ticket?.number || '').replace(/\D/g, '').slice(-4)
  if (seq) return `${code}-J${seq.padStart(4, '0')}`
  const tail = String(ticket?.id || '').replace(/\W/g, '').slice(-4).toUpperCase()
  return `${code}-J${tail || '0001'}`
}

export function invoiceReference(invoice, client) {
  const code = (client?.accountCode || 'INV').toString().toUpperCase()
  const num = String(invoice?.number || '').replace(/\D/g, '').slice(-4) || '0001'
  return `${code}-I${num.padStart(4, '0')}`
}

export function matchTicketsToInvoice(tickets, invoice) {
  const cid = String(invoice?.clientId || '')
  if (!cid) return []
  return (tickets || []).filter((t) => {
    if (String(t.clientId) !== cid) return false
    if (t.invoiceId && String(t.invoiceId) !== String(invoice.id)) return false
    if (['closed', 'cancelled'].includes(String(t.status || '').toLowerCase())) return false
    return true
  })
}
