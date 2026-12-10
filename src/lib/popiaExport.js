/**
 * POPIA data-subject export + local erase helpers.
 */
import * as db from './db.js'
import { STORES } from './db.js'
import { APP_VERSION } from '../config.js'
import { anonymizeClientRecord, downloadJson } from './popia.js'
import { softDelete } from './recycleBin.js'

export async function buildPopiaExportPackage({ clientId } = {}) {
  const company = await db.getCompany().catch(() => null)
  const clients = (await db.getAll(STORES.clients)) || []
  const invoices = (await db.getAll(STORES.invoices)) || []
  const quotes = (await db.getAll(STORES.quotes)) || []
  const tickets = (await db.getAll(STORES.tickets)) || []
  const payments = (await db.getAll(STORES.payments)) || []
  let employees = []
  try {
    employees = (await db.getAll(STORES.employees)) || []
  } catch {}

  const filterClient = (rows) =>
    clientId ? rows.filter((r) => String(r.clientId) === String(clientId)) : rows

  return {
    exportType: 'popia-data-subject-access',
    exportedAt: new Date().toISOString(),
    appVersion: APP_VERSION,
    controller: {
      name: company?.name || null,
      email: company?.email || null,
      phone: company?.phone || null,
      vatNumber: company?.vatNumber || null,
    },
    subjects: {
      clients: clientId ? clients.filter((c) => String(c.id) === String(clientId)) : clients,
      invoices: filterClient(invoices),
      quotes: filterClient(quotes),
      tickets: filterClient(tickets),
      payments: filterClient(payments),
      employees: clientId ? [] : employees,
    },
    notice:
      'Generated from local workspace data for POPIA access/portability. Review before sharing. Not legal advice.',
  }
}

export async function downloadPopiaExport(opts = {}) {
  const pack = await buildPopiaExportPackage(opts)
  const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `popia-export-${opts.clientId || 'workspace'}-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  return pack
}

export async function eraseClientSubject(clientId, { anonymize = true } = {}) {
  const id = String(clientId)
  const client = await db.get(STORES.clients, id)
  if (!client) throw new Error('Client not found')
  if (anonymize) {
    await db.put(STORES.clients, anonymizeClientRecord(client))
    return { mode: 'anonymized', id }
  }
  await softDelete(STORES.clients, id, { reason: 'popia-erase-request' })
  return { mode: 'soft-deleted', id }
}

export async function downloadClientPopiaPack(client, ctx) {
  const id = String(client?.id)
  const pack = {
    exportType: 'popia-client-pack',
    exportedAt: new Date().toISOString(),
    client,
    invoices: (ctx?.invoices || []).filter((i) => String(i.clientId) === id),
    tickets: (ctx?.tickets || []).filter((t) => String(t.clientId) === id),
    payments: (ctx?.payments || []).filter((p) => String(p.clientId) === id),
    quotes: (ctx?.quotes || []).filter((q) => String(q.clientId) === id),
  }
  downloadJson(`popia-client-${client.accountCode || client.id}-${new Date().toISOString().slice(0, 10)}.json`, pack)
  return pack
}
