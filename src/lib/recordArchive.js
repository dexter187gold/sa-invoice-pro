/**
 * Archive vs delete — resolved/closed/paid records stay for history.
 * Soft-delete (recycle bin) is intentional removal only.
 */
export function isTerminalTicketStatus(status) {
  const s = String(status || '').toLowerCase()
  return s === 'resolved' || s === 'closed' || s === 'cancelled'
}

export function isTerminalInvoiceStatus(status) {
  const s = String(status || '').toLowerCase()
  return s === 'paid' || s === 'cancelled' || s === 'void' || s === 'written_off'
}

export function isArchivedTicket(t) {
  if (!t) return false
  if (t.archived === true) return true
  return isTerminalTicketStatus(t.status)
}

export function isArchivedInvoice(inv) {
  if (!inv) return false
  if (inv.archived === true) return true
  return isTerminalInvoiceStatus(inv.status)
}

export function isPortalVisibleTicket(t) {
  if (!t) return false
  if (t.portalRemoved === true || t.portalVisible === false) return false
  if (t.deleted === true) return false
  return true
}

export function isPortalVisibleInvoice(inv) {
  if (!inv) return false
  if (inv.portalRemoved === true || inv.portalVisible === false) return false
  if (inv.deleted === true) return false
  return true
}

export function withTicketArchivePatch(ticket, { status, note, reason } = {}) {
  const nextStatus = status != null ? status : ticket.status
  const terminal = isTerminalTicketStatus(nextStatus)
  const history = Array.isArray(ticket.statusHistory) ? [...ticket.statusHistory] : []
  if (status != null && status !== ticket.status) {
    history.push({
      from: ticket.status,
      to: status,
      at: new Date().toISOString(),
      note: note || (terminal ? 'Archived for history' : 'Status change'),
    })
  }
  const patch = {
    ...ticket,
    status: nextStatus,
    statusHistory: history.slice(-40),
    updatedAt: new Date().toISOString(),
  }
  if (terminal) {
    patch.archived = true
    patch.archivedAt = ticket.archivedAt || new Date().toISOString()
    patch.archiveReason = reason || note || 'status'
    patch.closedAt = ticket.closedAt || new Date().toISOString()
  } else if (status != null && !terminal) {
    patch.archived = false
    patch.archivedAt = null
    patch.closedAt = null
  }
  return patch
}

export function withInvoiceArchivePatch(inv, { status, note, reason } = {}) {
  const nextStatus = status != null ? status : inv.status
  const terminal = isTerminalInvoiceStatus(nextStatus)
  const patch = {
    ...inv,
    status: nextStatus,
    updatedAt: new Date().toISOString(),
  }
  if (terminal) {
    patch.archived = true
    patch.archivedAt = inv.archivedAt || new Date().toISOString()
    patch.archiveReason = reason || note || 'status'
  } else if (status != null && !terminal) {
    patch.archived = false
    patch.archivedAt = null
  }
  return patch
}

export function filterByArchiveView(rows, view, isArchivedFn) {
  const v = view || 'active'
  if (v === 'all') return rows
  if (v === 'archive' || v === 'archived') return rows.filter((r) => isArchivedFn(r))
  return rows.filter((r) => !isArchivedFn(r))
}
