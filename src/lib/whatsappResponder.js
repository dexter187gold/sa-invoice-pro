/**
 * WhatsApp suggested replies for SA Invoice Pro (P6/P7).
 * Pure helpers — open wa.me with pre-filled ZA-tone messages.
 * Tone: friendly, clear, English-first with short Afrikaans options.
 * Supports both outbound status and inbound message response suggestions.
 * Offline-first keyword patterns; AI layer can wrap this later.
 */
import { toWaNumber } from './share.js'

export function openWhatsApp(phone, text) {
  const wa = toWaNumber(phone)
  const url = wa
    ? `https://wa.me/${wa}?text=${encodeURIComponent(text || '')}`
    : `https://wa.me/?text=${encodeURIComponent(text || '')}`
  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer')
  }
  return !!wa
}

export function waLink(phone, text) {
  const wa = toWaNumber(phone)
  return wa
    ? `https://wa.me/${wa}?text=${encodeURIComponent(text || '')}`
    : `https://wa.me/?text=${encodeURIComponent(text || '')}`
}

function clientName(client = {}) {
  return String(client.name || client.fullName || 'there').split(' ')[0]
}

function shopName(company = {}) {
  return company.name || 'our workshop'
}

function deviceLabel(job) {
  return job?.devices || job?.title || job?.device || job?.subject || 'device'
}

/**
 * Keyword-aware suggestions for inbound WhatsApp messages from clients.
 * Context-aware when job / invoice are passed.
 * Patterns are prioritised (higher number = more specific / urgent) so the best match appears first.
 * Full expanded pack covering common SA phone / IT repair desk queries.
 */
const INBOUND_PATTERNS = [
  {
    priority: 100,
    label: 'Water damage',
    re: /water|liquid|wet|rain|water damage|dropped in water|liquid damage|in the pool|in the bath/,
    text: (name, device) =>
      `Hi ${name}, please switch the *${device}* off immediately and do not charge it.\n\nBring it in as soon as possible — the sooner we open it, the better the chance of saving data and the board.`,
    af: (name) =>
      `Hi ${name}, skakel die toestel af en bring dit so gou as moontlik in. Moenie laai nie.`,
  },
  {
    priority: 95,
    label: 'FRP / Google lock',
    re: /frp|google lock|google account|locked out|forgot google|activation lock|factory reset protection/,
    text: (name, device) =>
      `Hi ${name}, for *${device}* FRP / Google lock we need the original Google account details or proof of ownership.\n\nBring the device + any proof (box, receipt, ID) and we can check options on the bench.`,
    af: (name) =>
      `Hi ${name}, vir FRP / Google lock het ons die oorspronklike Google-rekening of bewys van eienaarskap nodig.`,
  },
  {
    priority: 92,
    label: 'Data recovery',
    re: /data|photos|pictures|deleted|recovery|backup|lost photos|can you recover/,
    text: (name, device) =>
      `Hi ${name}, for data recovery on *${device}* bring it in powered off if possible.\n\nWe will check if the board and storage are still accessible. Success depends on the damage — we quote after diagnosis.`,
    af: (name) =>
      `Hi ${name}, bring die toestel in (afgeskakel) sodat ons kan kyk of data herwin kan word.`,
  },
  {
    priority: 90,
    label: 'Screen cracked / broken',
    re: /screen|cracked|broken screen|display|touch not working|black screen|smashed/,
    text: (name, device) =>
      `Hi ${name}, for a cracked / broken screen on *${device}* we can quote once we see it.\n\nBring it in (or send a clear photo of the damage) and we will check parts availability same day where possible.`,
    af: (name) =>
      `Hi ${name}, bring die toestel in (of stuur ’n foto) sodat ons ’n kwotasie vir die skerm kan gee.`,
  },
  {
    priority: 88,
    label: 'Battery / not charging',
    re: /battery|not charging|won.?t charge|dies fast|swelling|bloated|power issue/,
    text: (name, device) =>
      `Hi ${name}, battery / charging issues on *${device}* are common.\n\nBring it in so we can test the battery and charging port. Most replacements are done same day if we have stock.`,
    af: (name) =>
      `Hi ${name}, bring dit in sodat ons die battery en laaipoort kan toets.`,
  },
  {
    priority: 87,
    label: 'Software / update / stuck',
    re: /update|software|stuck|logo|boot loop|frozen|not turning on|black screen after|ios|android update/,
    text: (name, device) =>
      `Hi ${name}, software / update issues on *${device}* are often fixable on the bench.\n\nBring it in (and the charger) so we can diagnose. Reply with the exact model and what happens when you switch it on.`,
    af: (name) =>
      `Hi ${name}, bring dit in sodat ons die sagteware / opdatering kan kyk.`,
  },
  {
    priority: 86,
    label: 'Quote accepted',
    re: /accept|accepted|go ahead|proceed|yes please|ok go|approve|approved the quote|kwotasie aanvaar/,
    text: (name, device) =>
      `Hi ${name}, thanks — we will proceed with the quote on *${device}*.\n\nBring it in (or confirm drop-off time) and we will start as soon as it arrives. Reply with any preferred time.`,
    af: (name) =>
      `Hi ${name}, dankie — ons gaan voort met die kwotasie. Bring dit in of bevestig ’n tyd.`,
  },
  {
    priority: 85,
    label: 'Quote / price',
    re: /quote|price|how much|cost|kwotasie|prys|hoeveel/,
    text: (name, device) =>
      `Hi ${name}, for an accurate quote on *${device}* we need to see the unit (or clear photos + model).\n\nReply with the model + what is wrong, or bring it in and we will quote on the spot.`,
    af: (name) =>
      `Hi ${name}, stuur die model en wat fout is, of bring dit in vir ’n kwotasie.`,
  },
  {
    priority: 84,
    label: 'Bringing it in / drop-off',
    re: /bring it|bringing|drop.?off|drop off|coming in|on my way|in a bit|later today|vandag|bring dit/,
    text: (name, device, status, shop) =>
      `Hi ${name}, perfect — bring the *${device}* to *${shop}* when you can.\n\nWe are open Mon–Fri 08:30–17:00 and Sat 09:00–13:00. Reply with an approximate time and we will hold a spot.`,
    af: (name) =>
      `Hi ${name}, bring dit in wanneer jy kan. Stuur ’n tyd en ons hou ’n plek.`,
  },
  {
    priority: 83,
    label: 'Payment link',
    re: /payment link|pay link|link to pay|can i pay|how do i pay|online payment|betaal link/,
    text: (name) =>
      `Hi ${name}, I can send a payment link for the outstanding amount.\n\nReply with the invoice number or confirm the amount and I will share the link here.`,
    af: (name) =>
      `Hi ${name}, ek kan ’n betaalskakel stuur. Bevestig die faktuur of bedrag.`,
  },
  {
    priority: 82,
    label: 'Payment / paid',
    re: /paid|payment|proof of payment|pop|eft|transferred|betaal/,
    text: (name) =>
      `Hi ${name}, thank you for the payment.\n\nPlease send the proof of payment (screenshot or reference) so we can match it and release the device / invoice.`,
    af: (name) =>
      `Hi ${name}, dankie vir die betaling. Stuur asseblief die bewys van betaling.`,
  },
  {
    priority: 81,
    label: 'Ready for collection',
    re: /ready|collect|pickup|when can i fetch|afhaal|gereed|is it done|finished|complete/,
    text: (name, device, status) =>
      `Hi ${name}, *${device}* is *${status || 'ready for collection'}*.\n\nReply with a preferred collection time and we will hold it for you. Bring the job card or receipt if you have it.`,
    af: (name) =>
      `Hi ${name}, dit is gereed. Laat weet wanneer jy kan kom afhaal.`,
  },
  {
    priority: 79,
    label: 'Invoice / account query',
    re: /invoice|account|statement|balance|outstanding|how much do i owe|faktuur|rekening/,
    text: (name) =>
      `Hi ${name}, I can check your account / invoice balance.\n\nReply with the invoice number or client name and I will confirm the amount and status.`,
    af: (name) =>
      `Hi ${name}, ek kan die faktuur / rekening nagaan. Stuur die nommer of naam.`,
  },
  {
    priority: 78,
    label: 'ETA / how long',
    re: /how long|eta|when will it be ready|turnaround|how soon|hoe lank/,
    text: (name, device) =>
      `Hi ${name}, typical turnaround on *${device}* is same day to next day once we have parts and diagnose.\n\nWe will update you as soon as we open it. Reply if you need it urgently.`,
    af: (name) =>
      `Hi ${name}, gewoonlik dieselfde dag tot volgende dag. Ons laat weet.`,
  },
  {
    priority: 77,
    label: 'Parts ordered / ETA',
    re: /parts ordered|part ordered|waiting for parts|when will the part|onderdele bestel|wag vir onderdele/,
    text: (name, device) =>
      `Hi ${name}, parts for *${device}* are ordered.\n\nWe will update you as soon as they arrive and we can finish the repair. Typical arrival is 1–3 days.`,
    af: (name) =>
      `Hi ${name}, onderdele is bestel. Ons laat weet sodra dit hier is.`,
  },
  {
    priority: 76,
    label: 'Warranty / still broken',
    re: /warranty|guarantee|still broken|same problem|came back|under warranty/,
    text: (name, device) =>
      `Hi ${name}, sorry it is still not right. Bring the *${device}* back with the job card / receipt and we will check it under warranty or good will.\n\nReply with the job reference if you have it.`,
    af: (name) =>
      `Hi ${name}, bring dit terug met die kwitansie sodat ons dit weer kan kyk.`,
  },
  {
    priority: 75,
    label: 'Hours / open',
    re: /hours|open|when are you open|opening times|ure|oop/,
    text: (name, shop) =>
      `Hi ${name}, *${shop}* is open:\nMon–Fri 08:30–17:00\nSat 09:00–13:00\n\nReply if you need a specific slot or directions.`,
    af: (name) =>
      `Hi ${name}, ons is Ma–Vr 08:30–17:00 en Sa 09:00–13:00 oop.`,
  },
  {
    priority: 74,
    label: 'Parts / stock',
    re: /parts|stock|available|do you have|in stock|onderdele/,
    text: (name, device) =>
      `Hi ${name}, for *${device}* parts we check stock on the day.\n\nReply with the exact model and what needs replacing and we will confirm availability and price.`,
    af: (name) =>
      `Hi ${name}, stuur die model en wat gebreek is sodat ons voorraad kan check.`,
  },
  {
    priority: 73,
    label: 'Deposit / upfront',
    re: /deposit|upfront|pay first|how much deposit|deposito/,
    text: (name) =>
      `Hi ${name}, for most repairs we take a deposit or full payment on collection depending on the job.\n\nBring the device in and we will quote and confirm the next step.`,
    af: (name) =>
      `Hi ${name}, bring die toestel in — ons gee ’n kwotasie en bevestig deposito.`,
  },
  {
    priority: 72,
    label: 'Complaint / unhappy',
    re: /complaint|unhappy|not happy|bad service|still broken|same problem|klagte/,
    text: (name, shop) =>
      `Hi ${name}, sorry to hear that. Please reply with the job reference and what is still wrong.\n\nWe will check it again under warranty / good will at *${shop}*. Bring it in when you can.`,
    af: (name) =>
      `Hi ${name}, jammer om dit te hoor. Bring dit terug sodat ons dit weer kan kyk.`,
  },
  {
    priority: 71,
    label: 'Cancel / reschedule',
    re: /cancel|reschedule|change time|another day|can.t make it|afstel|ander tyd/,
    text: (name) =>
      `Hi ${name}, no problem — we can cancel or reschedule.\n\nReply with a new preferred day and time and we will confirm.`,
    af: (name) =>
      `Hi ${name}, geen probleem. Stuur ’n nuwe dag en tyd.`,
  },
  {
    priority: 70,
    label: 'Appointment / booking',
    re: /appointment|book|booking|slot|when can i come|afspraak/,
    text: (name, shop) =>
      `Hi ${name}, we can book you in at *${shop}*.\n\nReply with preferred day + time and we will confirm a slot.`,
    af: (name) =>
      `Hi ${name}, stuur ’n dag en tyd wat vir jou werk.`,
  },
  {
    priority: 68,
    label: 'Loaner / swap',
    re: /loaner|loan phone|swap|temporary phone|leen/,
    text: (name) =>
      `Hi ${name}, we do have loaners / swaps available depending on stock.\n\nBring your device in and we will see what we can do while we repair yours.`,
    af: (name) =>
      `Hi ${name}, ons het soms leentoestelle. Bring jou een in sodat ons kan kyk.`,
  },
  {
    priority: 66,
    label: 'iPhone specific',
    re: /iphone|ios|apple id|find my|icloud/,
    text: (name, device) =>
      `Hi ${name}, for *${device}* (iPhone) please make sure Find My / Activation Lock is off if you can, or bring proof of ownership.\n\nBring it in and we will diagnose the issue on the bench.`,
    af: (name) =>
      `Hi ${name}, vir iPhone bring dit in — ons kyk die probleem op die bank.`,
  },
  {
    priority: 65,
    label: 'POPIA / privacy',
    re: /popia|privacy|data|personal information|delete my data/,
    text: (name, shop) =>
      `Hi ${name}, we handle client data under POPIA. We only keep what is needed for the job and invoices.\n\nReply if you want a copy or to request deletion of specific records at *${shop}*.`,
    af: (name) =>
      `Hi ${name}, ons hanteer jou data volgens POPIA. Laat weet as jy iets wil uitvee.`,
  },
  {
    priority: 64,
    label: 'Samsung specific',
    re: /samsung|knox|one ui|galaxy/,
    text: (name, device) =>
      `Hi ${name}, for *${device}* (Samsung) bring it in so we can check the issue and parts.\n\nReply with the exact model (e.g. S23, A54) for a faster quote.`,
    af: (name) =>
      `Hi ${name}, stuur die Samsung model en bring dit in vir ’n check.`,
  },
  {
    priority: 60,
    label: 'Call-out / on-site',
    re: /call.?out|on.?site|come to me|home visit|office visit|callout/,
    text: (name, shop) =>
      `Hi ${name}, we do on-site / call-outs for certain jobs.\n\nReply with your area + what needs doing and we will confirm availability and a call-out fee from *${shop}*.`,
    af: (name) =>
      `Hi ${name}, stuur jou area en wat gedoen moet word vir ’n call-out.`,
  },
  {
    priority: 58,
    label: 'Load shedding',
    re: /load.?shedding|eskom|power|stage|blackout|no electricity/,
    text: (name, shop) =>
      `Hi ${name}, we are open during normal hours and keep going as best we can with load shedding.\n\nReply with preferred time and we will try to hold a slot at *${shop}*.`,
    af: (name) =>
      `Hi ${name}, ons is oop tydens normale ure. Stuur ’n tyd wat werk.`,
  },
  {
    priority: 55,
    label: 'General status',
    re: /status|update|any news|where is my|how is it going/,
    text: (name, device, status) =>
      `Hi ${name}, update on your *${device}*:\nStatus: *${status}*\n\nReply here if you need more detail or a collection time.`,
    af: (name) =>
      `Hi ${name}, status is in progress. Laat weet as jy meer detail nodig het.`,
  },
]

export function suggestInboundReplies({ message = '', client = {}, company = {}, job, invoice } = {}) {
  const text = String(message || '').toLowerCase()
  const name = clientName(client)
  const shop = shopName(company)
  const device = deviceLabel(job)
  const status = job?.status ? String(job.status).replace(/_/g, ' ') : 'in progress'

  const matches = INBOUND_PATTERNS.filter((p) => p.re.test(text))
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 6)

  const replies = matches.map((p) => {
    const en = typeof p.text === 'function' ? p.text(name, device, status, shop) : p.text
    const af = p.af ? (typeof p.af === 'function' ? p.af(name, device, status, shop) : p.af) : ''
    return {
      label: p.label,
      priority: p.priority,
      text: en,
      af,
      wa: waLink(client.phone || client.mobile || '', en),
      waAf: af ? waLink(client.phone || client.mobile || '', af) : '',
    }
  })

  // Fallback if nothing matched
  if (!replies.length) {
    const fallback = `Hi ${name}, thanks for the message.\n\nWe received it at *${shop}*. Reply with more detail (device model + what is wrong) or bring it in and we will assist.`
    replies.push({
      label: 'General reply',
      priority: 10,
      text: fallback,
      af: `Hi ${name}, dankie vir die boodskap. Stuur meer detail of bring die toestel in.`,
      wa: waLink(client.phone || client.mobile || '', fallback),
      waAf: waLink(client.phone || client.mobile || '', `Hi ${name}, dankie vir die boodskap.`),
    })
  }

  return replies
}

/** Convenience for job status outbound */
export function jobStatusReply({ job, client, company, status } = {}) {
  const name = clientName(client)
  const shop = shopName(company)
  const device = deviceLabel(job)
  const st = String(status || job?.status || 'in progress').replace(/_/g, ' ')
  return `Hi ${name}, update from *${shop}* on your *${device}*:\n\nStatus: *${st}*\nRef: ${job?.number || job?.id || '—'}\n\nReply on this chat if you have questions.`
}

/** Backwards-compatible name used by the enhanced responder module. */
export const suggestReplies = suggestInboundReplies
