/** Printable job slip + deep link (P2.12). */
import { ticketDeepLink } from './share'
import { jobReference } from './jobCardApproval.js'
import { passportSummary } from './devicePassport'
import { loadJsPdf } from './loadJsPdf'
import { readMediaBlob } from './mediaOpfs'

export function buildJobSlipHtml(ticket, company = {}, client = {}) {
  const link = ticketDeepLink(ticket?.id)
  const device = passportSummary(ticket?.passport) || ticket?.devices || ''
  const co = company.name || 'Workshop'
  const ref = jobReference(ticket, client)
  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Job ${ticket?.title || ''}</title>
<style>
body{font-family:system-ui,sans-serif;padding:24px;color:#111;max-width:480px;margin:0 auto}
h1{font-size:18px;margin:0 0 4px}.muted{color:#555;font-size:13px}
.box{border:2px solid #111;border-radius:12px;padding:16px;margin-top:12px}
.qr{font-family:ui-monospace,monospace;font-size:11px;word-break:break-all;background:#f4f4f5;padding:10px;border-radius:8px;margin-top:12px}
@media print{button{display:none}}
</style></head><body>
<button onclick="print()">Print</button>
<h1>${co}</h1>
<p class="muted">Job card · ${new Date().toLocaleString()}</p>
<div class="box">
  <strong>${ticket?.title || 'Job'}</strong>
  <p class="muted">Ref: ${ref} · Status: ${ticket?.status || 'open'} · Priority: ${ticket?.priority || 'normal'}</p>
  <p>Client: ${client?.name || ticket?.contactName || '—'}</p>
  <p>Phone: ${ticket?.contactPhone || client?.phone || '—'}</p>
  ${device ? `<p>Device: ${device}</p>` : ''}
  <p class="muted">${(ticket?.description || ticket?.notes || '').toString().slice(0, 280)}</p>
  <div class="qr">Open in app:<br/>${link}</div>
</div>
<script>setTimeout(()=>print(),400)</script>
</body></html>`
}

export function printJobSlip(ticket, company, client) {
  const html = buildJobSlipHtml(ticket, company, client)
  const w = window.open('', '_blank', 'noopener,noreferrer')
  if (!w) return false
  w.document.write(html)
  w.document.close()
  return true
}

export async function buildJobCardPdf(ticket, company = {}, client = {}) {
  const JsPdf = await loadJsPdf()
  const doc = new JsPdf({ unit: 'mm', format: 'a4' })
  const left = 15
  const width = 180
  let y = 18
  const ref = jobReference(ticket, client)
  const title = String(ticket?.title || ticket?.number || ticket?.jobNumber || ticket?.id || 'Job card')
  const status = String(ticket?.status || 'open').replace(/_/g, ' ')
  const addSection = (label, value) => {
    if (value == null || String(value).trim() === '') return
    const lines = doc.splitTextToSize(String(value), width)
    const needed = 8 + lines.length * 5
    if (y + needed > 275) { doc.addPage(); y = 18 }
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(22, 101, 52)
    doc.text(label.toUpperCase(), left, y)
    y += 5
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(40, 50, 60)
    doc.text(lines, left, y)
    y += lines.length * 5 + 5
  }
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.setTextColor(15, 23, 42)
  doc.text(String(company?.name || 'SA Invoice Pro'), left, y)
  y += 8
  doc.setFontSize(12)
  doc.text(String(ref || title), left, y)
  y += 7
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(100, 116, 139)
  doc.text(`Status: ${status} · ${new Date().toLocaleString('en-ZA')}`, left, y)
  y += 10
  addSection('Reference', ref)
  addSection('Job title', ticket?.title)
  addSection('Client', client?.name || ticket?.contactName)
  addSection('Phone', ticket?.contactPhone || client?.phone)
  addSection('Site', ticket?.siteAddress)
  addSection('Priority', ticket?.priority)
  addSection('Notes', ticket?.notes || ticket?.description)
  addSection('Work done', ticket?.workDone)
  const blob = doc.output('blob')
  const name = `job-${String(ref || ticket?.id || 'card').replace(/[^a-z0-9._-]+/gi, '-')}.pdf`
  return new File([blob], name, { type: 'application/pdf' })
}

export async function getJobCardShareFiles(ticket, jobPdfFile) {
  const files = []
  if (jobPdfFile) files.push(jobPdfFile)
  try {
    const media = ticket?.attachments || ticket?.photos || []
    for (const m of media.slice(0, 4)) {
      const blob = await readMediaBlob?.(m)
      if (blob) files.push(new File([blob], m.name || 'attachment.jpg', { type: blob.type || 'image/jpeg' }))
    }
  } catch {}
  return files
}
