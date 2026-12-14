/**
 * Q7 — Ticket status machine, reminders, assignment, SLA helpers
 */
import * as db from './db'
import { STORES } from './db'
import { withTicketArchivePatch, isTerminalTicketStatus } from './recordArchive.js'
import { fireWebhook } from './webhooks.js'

export const TICKET_FLOW = {
  draft: ['open', 'closed'],
  open: ['in_progress', 'waiting', 'closed', 'draft'],
  in_progress: ['waiting', 'resolved', 'open'],
  waiting: ['in_progress', 'resolved', 'closed', 'open'],
  resolved: ['closed', 'open'],
  closed: ['open'],
  new: ['open', 'in_progress', 'closed'],
  diagnosing: ['in_progress', 'waiting', 'open'],
  waiting_parts: ['in_progress', 'waiting', 'open'],
  ready: ['resolved', 'closed', 'in_progress'],
}

export function normalizeTicketStatus(status) {
  const s = String(status || 'open').toLowerCase()
  const map = {
    new: 'open',
    diagnosing: 'in_progress',
    waiting_parts: 'waiting',
    ready: 'resolved',
    cancelled: 'closed',
    done: 'resolved',
    complete: 'resolved',
  }
  return map[s] || s
}

export function nextStatuses(current) {
  const key = normalizeTicketStatus(current)
  const raw = TICKET_FLOW[current] || TICKET_FLOW[key] || TICKET_FLOW.open
  return [...new Set(raw || [])]
}

export function canTransition(from, to) {
  if (!to || from === to) return true
  const f = normalizeTicketStatus(from)
  const t = normalizeTicketStatus(to)
  if (f === t) return true
  const allowed = TICKET_FLOW[from] || TICKET_FLOW[f] || TICKET_FLOW.open
  return allowed.includes(to) || allowed.includes(t) || (TICKET_FLOW[f] || []).includes(t)
}

export function describeTicketFlow() {
  return Object.entries(TICKET_FLOW)
    .filter(([k]) => !['new', 'diagnosing', 'waiting_parts', 'ready'].includes(k))
    .map(([from, to]) => ({ from, to }))
}

export const PRIORITY_ORDER = { critical: 0, high: 1, normal: 2, low: 3 }

export async function setTicketStatus(ticketId, status, note, { force = false } = {}) {
  const store = STORES.tickets || 'tickets'
  const t = await db.get(store, ticketId)
  if (!t) throw new Error('Ticket not found')
  const from = t.status || 'open'
  if (!force && from !== status && !canTransition(from, status)) {
    const allowed = nextStatuses(from).join(', ') || 'none'
    throw new Error(`Cannot move job from "${from}" to "${status}". Allowed: ${allowed}`)
  }
  if (!force && t.approvalStatus === 'awaiting_client_approval' && status !== 'draft' && status !== from) {
    throw new Error('Job is awaiting client approval — approve/reject on portal, or cancel approval first')
  }
  const patch = withTicketArchivePatch(t, {
    status,
    note: note || undefined,
    reason: isTerminalTicketStatus(status) ? 'status-archive' : 'status',
  })
  if (status === 'open' || status === 'in_progress') {
    patch.reopenedAt = new Date().toISOString()
  }
  if (status === 'open' && t.approvalStatus === 'awaiting_client_approval' && force) {
    patch.approvalStatus = 'approved'
    patch.approvalDecidedAt = new Date().toISOString()
  }
  await db.put(store, patch)
  try {
    await fireWebhook('ticket.status_changed', {
      ticketId,
      from,
      to: status,
      note: note || null,
      title: patch.title || t.title || null,
      clientId: patch.clientId || t.clientId || null,
    })
    if (status === 'resolved' || status === 'closed') {
      await fireWebhook('ticket.done', {
        ticketId,
        status,
        title: patch.title || t.title || null,
        clientId: patch.clientId || t.clientId || null,
      })
    }
  } catch {}
  return patch
}

export async function assignTicket(ticketId, assignee) {
  const store = STORES.tickets || 'tickets'
  const t = await db.get(store, ticketId)
  if (!t) throw new Error('Ticket not found')
  const patch = {
    ...t,
    assignee: assignee || '',
    assignedAt: assignee ? new Date().toISOString() : null,
    updatedAt: new Date().toISOString(),
  }
  await db.put(store, patch)
  return patch
}

export async function addTicketReminder(ticketId, { dueAt, message }) {
  const store = STORES.tickets || 'tickets'
  const t = await db.get(store, ticketId)
  if (!t) throw new Error('Ticket not found')
  const reminders = Array.isArray(t.reminders) ? t.reminders : []
  reminders.push({
    id: 'rm-' + Date.now().toString(36),
    dueAt: dueAt || new Date(Date.now() + 86400000).toISOString(),
    message: message || 'Follow up',
    createdAt: new Date().toISOString(),
    done: false,
  })
  const patch = { ...t, reminders, updatedAt: new Date().toISOString() }
  await db.put(store, patch)
  return patch
}

export function sortTickets(list, mode = 'updated') {
  const arr = Array.isArray(list) ? [...list] : []
  if (mode === 'priority') {
    arr.sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9))
  } else if (mode === 'status') {
    const order = ['draft', 'open', 'in_progress', 'waiting', 'resolved', 'closed']
    arr.sort((a, b) => order.indexOf(normalizeTicketStatus(a.status)) - order.indexOf(normalizeTicketStatus(b.status)))
  } else {
    arr.sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')))
  }
  return arr
}

export function slaHours(priority) {
  if (priority === 'critical' || priority === 'urgent') return 4
  if (priority === 'high') return 24
  if (priority === 'low') return 72
  return 48
}

export function isOverdueTicket(ticket) {
  if (!ticket || ticket.status === 'closed' || ticket.status === 'resolved') return false
  const start = new Date(ticket.createdAt || ticket.updatedAt || 0).getTime()
  if (!start) return false
  const limit = slaHours(ticket.priority) * 3600000
  return Date.now() - start > limit
}

function invoiceTotals(lines, vatRate, vatEnabled) {
  const exclusive = (lines || []).reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.price) || 0), 0)
  const vat = vatEnabled ? exclusive * (Number(vatRate) || 0) : 0
  return { exclusive, vat, total: exclusive + vat }
}

export async function invoiceFromTicket(ticket, opts = {}) {
  const {
    invoices = [],
    vatRate = 0.15,
    vatEnabled = true,
    force = false,
    markResolved = true,
    defaultRate = 0,
  } = opts
  if (!ticket) throw new Error('No ticket')
  if (ticket.invoiceId && !force) {
    const existing = (invoices || []).find((i) => String(i.id) === String(ticket.invoiceId))
    if (existing) return { ...existing, _alreadyInvoiced: true }
  }
  const nums = (invoices || []).map((i) => {
    const m = String(i.number || '').match(/(\d+)/)
    return m ? Number(m[1]) : 0
  })
  const next = Math.max(0, ...nums) + 1
  const number = `INV-${String(next).padStart(4, '0')}`
  const lines = []
  const labourPrice = Number(ticket.labourAmount || ticket.amount || defaultRate) || 0
  if (labourPrice > 0 || ticket.title) {
    const desc = [
      ticket.title || ticket.subject || 'Job work',
      ticket.workDone ? `Work: ${ticket.workDone}` : '',
    ]
      .filter(Boolean)
      .join('\n')
    lines.push({ description: desc || 'Service', qty: 1, price: labourPrice })
  }
  if (Array.isArray(ticket.parts) && ticket.parts.length) {
    for (const part of ticket.parts) {
      lines.push({
        description: part.name || part.description || 'Part',
        qty: Number(part.qty) || 1,
        price: Number(part.price) || 0,
      })
    }
  }
  if (!lines.length) {
    lines.push({ description: ticket.title || 'Job card service', qty: 1, price: defaultRate })
  }
  const totals = invoiceTotals(lines, vatRate, vatEnabled)
  const today = new Date().toISOString().slice(0, 10)
  const payload = {
    clientId: ticket.clientId || '',
    clientName: ticket.contactName || '',
    number,
    date: today,
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    status: 'unpaid',
    lines,
    notes: `From job card ${ticket.id}${ticket.contactName ? ` · ${ticket.contactName}` : ''}`,
    amountPaid: 0,
    amountDue: totals.total,
    total: totals.total,
    exclusive: totals.exclusive,
    vatAmount: totals.vat,
    fromTicketId: ticket.id,
    technician: ticket.assignee || ticket.technician || '',
    siteAddress: ticket.siteAddress || '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  const inv = await db.add(STORES.invoices, payload)
  const history = Array.isArray(ticket.statusHistory) ? [...ticket.statusHistory] : []
  const nextStatus =
    markResolved && !['closed', 'resolved'].includes(ticket.status) ? 'resolved' : ticket.status
  if (nextStatus !== ticket.status) {
    history.push({ from: ticket.status, to: nextStatus, at: new Date().toISOString(), note: 'Invoiced (one-shot)' })
  }
  try {
    const invoicedTicket = withTicketArchivePatch(
      {
        ...ticket,
        invoiceId: inv.id,
        invoiceNumber: inv.number,
        invoicedAt: new Date().toISOString(),
        statusHistory: history.slice(-40),
      },
      {
        status: nextStatus || ticket.status,
        note: 'Invoiced — archived for history',
        reason: 'invoiced',
      },
    )
    await db.put(STORES.tickets, invoicedTicket)
  } catch {}
  return inv
}

export async function softDeleteTicket(id, meta = {}) {
  const { softDelete } = await import('./recycleBin.js')
  return softDelete(STORES.tickets || 'tickets', id, { reason: 'user-delete', ...meta })
}
