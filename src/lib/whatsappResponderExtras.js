/**
 * Extra inbound WhatsApp patterns + collection nudge (6.80.0).
 * Merged by suggestInboundRepliesEnhanced / used from Inbox Smart Suggest.
 */
import { suggestInboundReplies, suggestReplies, openWhatsApp as openWa } from './whatsappResponder.js'

function clientName(client = {}, fallback = 'there') {
  return client.name || client.fullName || fallback
}
function shopName(company = {}) {
  return company.name || company.tradingName || 'the shop'
}
function deviceLabel(job = {}) {
  return job.devices || job.passport?.model || job.title || 'device'
}
function waLink(phone, text) {
  const clean = String(phone || '').replace(/\D/g, '')
  if (!clean) return ''
  const num = clean.startsWith('0') ? '27' + clean.slice(1) : clean
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`
}

const EXTRA_PATTERNS = [
  { priority: 27, label: 'Invoice PDF / statement', re: /pdf|statement|copy of invoice|resend invoice|send invoice|email invoice/, text: (name) => `Hi ${name}, I can resend the invoice or statement PDF.\n\nPlease confirm the email address or I can WhatsApp the PDF from the desk.`, af: (name) => `Hi ${name}, ek kan die faktuur of statement PDF stuur. Bevestig die e-pos asseblief.` },
  { priority: 26, label: 'Loaner / swap phone', re: /loaner|swap phone|temporary phone|spare phone|leentoestel/, text: (name, device) => `Hi ${name}, we can arrange a loaner / swap unit while your *${device}* is on the bench, subject to stock and a deposit.\n\nLet me know if you need one.`, af: (name) => `Hi ${name}, ons kan 'n leentoestel reël as voorraad toelaat (deposito).` },
  { priority: 24, label: 'Deposit required', re: /deposit|upfront|pay first|half now/, text: (name, device) => `Hi ${name}, for this repair on your *${device}* we usually take a deposit before ordering parts.\n\nI will send the amount and banking details once you confirm.`, af: (name) => `Hi ${name}, ons vra gewoonlik 'n deposito voor ons onderdele bestel.` },
  { priority: 23, label: 'On-site / call-out', re: /on.?site|call.?out|come to (my|the)|home visit|office visit|at my place/, text: (name, device, status, shop) => `Hi ${name}, we do on-site / call-out work where possible.\n\nPlease share the suburb and preferred window — call-out fees may apply outside *${shop}* catchment.`, af: (name) => `Hi ${name}, ons doen call-outs. Laat weet jou area en tyd.` },
  { priority: 21, label: 'Load shedding pickup', re: /load.?shedding|stage [0-9]|eskom/, text: (name, device, status, shop) => `Hi ${name}, during load shedding we may pause bench work but collection at *${shop}* is still possible if the shop has power.\n\nConfirm before you drive — reply and I will check.`, af: (name) => `Hi ${name}, tydens beurtkrag kan werk stilhou. Bevestig voor jy kom afhaal.` },
  { priority: 19, label: 'Job card / reference', re: /job (card|number|ref)|ticket number|reference number|werkkaart/, text: (name, device) => `Hi ${name}, your job reference is on the job card we gave you (or in our earlier WhatsApp).\n\nIf you lost it, reply with your name and *${device}* model and I will look it up.`, af: (name) => `Hi ${name}, stuur jou naam en model as jy die werkkaart nommer verloor het.` },
  { priority: 17, label: 'POPIA / privacy', re: /popia|privacy|delete my data|personal data|gdpr/, text: (name) => `Hi ${name}, we handle personal and device data under POPIA.\n\nYou can request a copy of your records or deletion (where legally allowed) — email or reply here and we will process it.`, af: (name) => `Hi ${name}, jy kan jou data of rekords aanvra of verwydering versoek onder POPIA.` },
  { priority: 14, label: 'Collection overdue', re: /still at shop|still there|when collect|left device/, text: (name, device, status, shop) => `Hi ${name}, friendly reminder — your *${device}* is still with us at *${shop}*.\n\nPlease arrange collection when you can. Reply if you need a later window.`, af: (name) => `Hi ${name}, vriendelike herinnering — jou toestel is nog by ons. Reël asseblief afhaal.` },
]

export function collectionOverdueNudge({ job, client = {}, company = {}, daysWaiting = 3 } = {}) {
  const name = clientName(client)
  const shop = shopName(company)
  const device = deviceLabel(job)
  const text = `Hi ${name}, your *${device}* has been ready for about ${daysWaiting} day(s) at *${shop}*.\n\nPlease collect when you can. Reply if you need a different arrangement.`
  return {
    label: 'Collection overdue',
    text,
    af: `Hi ${name}, jou *${device}* is al ±${daysWaiting} dag(e) gereed by *${shop}*. Reël asseblief afhaal.`,
    wa: waLink(client.phone || client.mobile || '', text),
  }
}

/** Enhanced inbound suggest: core patterns + 6.80 extras, de-duped by label */
export function suggestInboundRepliesEnhanced(opts = {}) {
  const base = suggestInboundReplies(opts)
  const message = String(opts.message || '').toLowerCase()
  const name = clientName(opts.client || {})
  const shop = shopName(opts.company || {})
  const device = deviceLabel(opts.job)
  const status = opts.job?.status ? String(opts.job.status).replace(/_/g, ' ') : 'in progress'
  const company = opts.company || {}

  const extra = EXTRA_PATTERNS.filter((p) => p.re.test(message)).map((p) => {
    const text = p.text(name, device, status, shop, company)
    const af = p.af ? p.af(name, device, status, shop, company) : undefined
    return {
      label: p.label,
      text,
      af,
      wa: waLink(opts.client?.phone || opts.client?.mobile || '', text),
      waAf: af ? waLink(opts.client?.phone || opts.client?.mobile || '', af) : '',
      priority: p.priority,
    }
  })

  const seen = new Set()
  const merged = []
  for (const r of [...extra, ...base]) {
    if (seen.has(r.label)) continue
    seen.add(r.label)
    merged.push(r)
  }
  return merged.slice(0, 8)
}

export { suggestInboundReplies, suggestReplies, openWa as openWhatsApp }
