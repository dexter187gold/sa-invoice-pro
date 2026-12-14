/**
 * Invoice outbound share + webhook helpers (keeps InvoiceEdit thinner).
 */
import { buildJobCardPdf } from './ticketPrint.js'
import { fireWebhook } from './webhooks.js'
import { shareFilesWithCaption, downloadPdfBlob } from './pdfOpen.js'
import { openWhatsApp } from './share.js'

export async function fireInvoiceSaveWebhooks({ isNew, prevStatus, payload }) {
  try {
    if (isNew) {
      await fireWebhook('invoice.created', {
        number: payload.number, clientId: payload.clientId, total: payload.total, status: payload.status,
      })
    } else {
      await fireWebhook('invoice.updated', {
        id: payload.id, number: payload.number, status: payload.status, total: payload.total,
      })
      if (prevStatus && prevStatus !== payload.status) {
        await fireWebhook('invoice.status_changed', {
          id: payload.id, number: payload.number, from: prevStatus, to: payload.status, clientId: payload.clientId,
        })
      }
    }
    if (payload.status === 'paid') {
      await fireWebhook('invoice.paid', {
        id: payload.id || null, number: payload.number, total: payload.total, clientId: payload.clientId,
      })
    }
  } catch {}
}

export async function shareInvoiceWithOptionalJob({
  invoiceFile, caption, fileName, ticketId, tickets, company, client, phone, toast,
}) {
  const files = invoiceFile ? [invoiceFile] : []
  if (ticketId) {
    try {
      const job = (tickets || []).find((t) => String(t.id) === String(ticketId))
      if (job) {
        const jobFile = await buildJobCardPdf(job, company || {}, client || {})
        if (jobFile) files.push(jobFile)
      }
    } catch (err) {
      console.warn('[share] job pdf', err)
    }
  }
  const text = caption + (files.length > 1 ? '\n\n(Job card PDF attached.)' : '')
  const shared = await shareFilesWithCaption(files, text, fileName)
  if (shared === true) {
    toast?.('Invoice' + (files.length > 1 ? ' + job card' : '') + ' shared — choose WhatsApp', 'success')
    return { shared: true }
  }
  if (shared?.cancelled) return { cancelled: true }
  if (invoiceFile) await downloadPdfBlob(invoiceFile, fileName)
  openWhatsApp(phone || '', text)
  toast?.('PDF downloaded. WhatsApp opened with caption — attach the file if needed.', 'info')
  return { fallback: true }
}
