/**
 * WhatsApp suggested replies for SA Invoice Pro (P6/P7).
 * Pure helpers — open wa.me with pre-filled ZA-tone messages.
 * Tone: friendly, clear, English-first with short Afrikaans options.
 * Supports both outbound status and inbound message response suggestions.
 */
import { formatMoney } from './money'
import { buildChaseMessage } from './chasePack'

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

export function suggestReplies({ type = 'general', job, invoice, client = {}, company = {} } = {}) {
  const name = clientName(client)
  const shop = shopName(company)
  const device = deviceLabel(job)
  const replies = []

  if (type === 'job_status' && job) {
    const status = String(job.status || 'open').toLowerCase()
    if (status.includes('ready') || status === 'resolved' || status === 'collected') {
      replies.push({
        label: 'Ready for collection',
        text: `Hi ${name}, hope you are well.\n\nYour *${device}* is ready for collection at *${shop}*.\n\nPlease bring ID and the job reference. See you soon!`,
        af: `Hi ${name}, jou *${device}* is gereed vir afhaal by *${shop}*. Sien jou binnekort!`,
      })
    } else if (status.includes('parts') || status.includes('waiting')) {
      replies.push({
        label: 'Waiting on parts',
        text: `Hi ${name}, quick update on your *${device}*.\n\nWe are still waiting on the part. I will WhatsApp the moment it arrives and we start the repair.\n\nAny questions, just reply.`,
        af: `Hi ${name}, ons wag nog op die onderdeel vir jou *${device}*. Ek stuur 'n WhatsApp sodra dit hier is.`,
      })
    } else {
      replies.push({
        label: 'Status update',
        text: `Hi ${name}, hope you are well.\n\nQuick update on your *${device}* at *${shop}*: we are busy with the repair. I will keep you posted.\n\nReply if you need anything.`,
        af: `Hi ${name}, ons is besig met jou *${device}* by *${shop}*. Ek hou jou op hoogte.`,
      })
    }
  }

  if (type === 'invoice' && invoice) {
    const bal = Number(invoice.amountDue ?? invoice.balance ?? invoice.total) || 0
    replies.push({
      label: 'Invoice / payment',
      text: buildChaseMessage(invoice, client, company),
      af: `Hi ${name}, vriendelike herinnering aan faktuur *${invoice.number || ''}* — balans *${formatMoney(bal)}*. Dankie!`,
    })
    replies.push({
      label: 'Payment details',
      text: `Hi ${name}, here are the payment details for invoice *${invoice.number || ''}* (${formatMoney(bal)}).\n\nBank: ${company.bankName || 'see invoice'}\nAccount: ${company.accountNumber || 'on the PDF'}\n\nPlease use the invoice number as reference. Thank you!`,
    })
  }

  if (type === 'quote') {
    replies.push({
      label: 'Quote follow-up',
      text: `Hi ${name}, hope you are well.\n\nJust following up on the quote for your *${device}*. Let me know if you would like to go ahead or if you have any questions.\n\nThank you!`,
      af: `Hi ${name}, ek volg net op die kwotasie vir jou *${device}*. Laat weet as jy wil voortgaan.`,
    })
  }

  replies.push({
    label: 'General reply',
    text: `Hi ${name}, thanks for the message.\n\nHow can I help you today at *${shop}*?`,
    af: `Hi ${name}, dankie vir die boodskap. Hoe kan ek help?`,
  })

  return replies.map((r) => ({
    ...r,
    wa: waLink(client.phone || client.mobile || '', r.text),
    waAf: r.af ? waLink(client.phone || client.mobile || '', r.af) : '',
  }))
}

/**
 * Keyword-aware suggestions for inbound WhatsApp messages from clients.
 * Context-aware when job / invoice are passed.
 * Patterns are prioritised (higher number = more specific / urgent) so the best match appears first.
 * Full expanded pack covering common SA phone / IT repair desk queries.
 */
const INBOUND_PATTERNS = [
  { priority: 100, label: 'Water damage', re: /water|liquid|wet|rain|water damage|dropped in water|liquid damage/, text: (name, device) => `Hi ${name}, please switch the *${device}* off immediately and do not charge it.\n\nBring it in as soon as possible — the sooner we open it, the better the chance of saving data and the board.`, af: (name) => `Hi ${name}, skakel die toestel af en bring dit so gou as moontlik in. Moenie laai nie.` },
  { priority: 95, label: 'FRP / lock / wipe', re: /frp|google lock|account lock|forgot password|frp bypass|wipe|factory reset|erase|locked out/, text: (name, device) => `Hi ${name}, we can assist with FRP / Google account lock or factory wipe on your *${device}*.\n\nPlease bring proof of ownership (invoice or ID matching the account). We will assess on the bench.`, af: (name) => `Hi ${name}, ons kan help met die Google-slot of wipe. Bring bewys van eienaarskap.` },
  { priority: 90, label: 'No power / black screen', re: /black screen|not turning on|won't turn on|dead|no power|not starting|boot loop|won't boot/, text: (name, device) => `Hi ${name}, we can diagnose the no-power or black screen issue on your *${device}*.\n\nPlease drop it off so we can test the board and battery.`, af: (name) => `Hi ${name}, ons kan die swart skerm of geen krag diagnoseer. Bring dit in.` },
  { priority: 85, label: 'Data recovery', re: /data recovery|recover data|photos gone|deleted|backup fail|lost data|photos missing/, text: (name, device) => `Hi ${name}, we can try data recovery on your *${device}*.\n\nSuccess depends on the damage and whether it still powers on. Bring it in for assessment.`, af: (name) => `Hi ${name}, ons kan probeer om data te herstel. Bring dit in vir beoordeling.` },
  { priority: 80, label: 'Cracked / broken screen', re: /cracked screen|broken screen|smashed screen|screen crack|cracked display|skerm gebreek/, text: (name, device) => `Hi ${name}, we can replace the screen on your *${device}*.\n\nBring it in for a quote — we use quality parts and the repair is usually quick.`, af: (name) => `Hi ${name}, ons kan die skerm vervang. Bring dit in vir 'n kwotasie.` },
  { priority: 75, label: 'Battery', re: /battery|batt|battery health|swollen|not holding charge|dies quickly/, text: (name, device) => `Hi ${name}, battery replacements are common. We can fit a new battery on your *${device}*.\n\nWould you like a quote or to drop it off?`, af: (name) => `Hi ${name}, ons kan die battery vervang. Wil jy 'n kwotasie?` },
  { priority: 70, label: 'Charging port', re: /charging port|usb port|not charging|charge port|loose charge|won't charge/, text: (name, device) => `Hi ${name}, charging port repairs are common. We can replace or clean the port on your *${device}*.\n\nWould you like a quote or to drop it off?`, af: (name) => `Hi ${name}, ons kan die laaipoort herstel. Wil jy 'n kwotasie of aflewering?` },
  { priority: 65, label: 'Biometrics', re: /face id|faceid|fingerprint|touch id|biometric|sensor/, text: (name, device) => `Hi ${name}, we can check the Face ID / fingerprint sensor on your *${device}*.\n\nSome models need parts; others can be calibrated. Bring it in for a look.`, af: (name) => `Hi ${name}, ons kan die vingerafdruk of Face ID kyk. Bring dit in.` },
  { priority: 60, label: 'Board repair', re: /motherboard|logic board|main board|board damage|water board/, text: (name, device) => `Hi ${name}, board-level repairs are possible on many models. We will assess the *${device}* on the bench.\n\nData recovery may be possible depending on damage.`, af: (name) => `Hi ${name}, ons kan board-herstel probeer. Bring dit in vir beoordeling.` },
  { priority: 55, label: 'Software / virus', re: /virus|malware|slow|hang|freeze|software|app crash|update fail|icloud|google account|bloatware|adware/, text: (name, device) => `Hi ${name}, we can clean and optimise your *${device}* — remove viruses, fix slow performance, or sort app issues.\n\nBring it in and we will diagnose. Backup first if possible.`, af: (name) => `Hi ${name}, ons kan die sagteware skoonmaak of virusse verwyder. Bring dit in.` },
  { priority: 50, label: 'Warranty', re: /warranty|guarantee|warrantee|return|faulty again|still broken|same problem/, text: (name, device) => `Hi ${name}, if the repair on your *${device}* is still under warranty please bring it back with the original job card or invoice.\n\nWe will check and sort it.`, af: (name) => `Hi ${name}, as dit nog onder waarborg is, bring die kwitansie en die toestel terug.` },
  { priority: 45, label: 'Network / SIM', re: /sim|network|signal|no service|wifi|data not working|no data|mobile data|apn/, text: (name, device) => `Hi ${name}, we can check the SIM, network settings, or antenna on your *${device}*.\n\nBring the phone and the SIM card. Sometimes a settings reset fixes it.`, af: (name) => `Hi ${name}, ons kan die SIM of netwerk kyk. Bring die foon en SIM.` },
  { priority: 42, label: 'Appointment / booking', re: /book|appointment|slot|when can I|bring in|drop off|available|tomorrow|today/, text: (name, device, status, shop) => `Hi ${name}, we can book a drop-off for your *${device}* at *${shop}*.\n\nWhat day and time works for you? We are open Mon–Fri 08:30–17:00, Sat 09:00–13:00.`, af: (name) => `Hi ${name}, ons kan 'n afspraak reël. Watter dag en tyd werk vir jou?` },
  { priority: 41, label: 'Complaint / unhappy', re: /complaint|unhappy|angry|not happy|bad service|poor|disappointed|issue with|problem with service/, text: (name, device, status, shop) => `Hi ${name}, sorry to hear that. Please tell me more about the issue with your *${device}* so I can help sort it at *${shop}*.\n\nWe want to make it right.`, af: (name) => `Hi ${name}, jammer om dit te hoor. Vertel my meer sodat ons dit kan regmaak.` },
  { priority: 40, label: 'Accessories', re: /screen protector|tempered glass|case|cover|charger|cable|earphone|headset|power bank/, text: (name) => `Hi ${name}, we stock screen protectors, cases, chargers and cables for most models.\n\nPop in or tell me the model and I will check stock.`, af: (name) => `Hi ${name}, ons het skermbeskermers, kasies en laaiers. Laat weet die model.` },
  { priority: 38, label: 'iPhone specific', re: /iphone|apple|ios/, text: (name, device) => `Hi ${name}, we specialise in iPhone repairs for your *${device}*.\n\nScreens, batteries, cameras — bring it in for a quick quote.`, af: (name) => `Hi ${name}, ons doen iPhone herstel. Bring dit in vir 'n kwotasie.` },
  { priority: 37, label: 'Samsung specific', re: /samsung|galaxy|android/, text: (name, device) => `Hi ${name}, Samsung / Galaxy repairs are our bread and butter for your *${device}*.\n\nWhat is the issue?`, af: (name) => `Hi ${name}, ons kan die Samsung herstel. Wat is die probleem?` },
  { priority: 35, label: 'Status update', re: /status|update|progress|how.?s (it|my)|when (will|is)|klaar|gereed/, text: (name, device, status) => `Hi ${name}, quick update on your *${device}*.\n\nCurrent status: *${status}*.\n\nI will keep you posted. Any questions, just reply.`, af: (name, device, status) => `Hi ${name}, status van jou *${device}* is *${status}*. Ek hou jou op hoogte.` },
  { priority: 34, label: 'Ready for collection', re: /ready|collect|afhaal|pick.?up|klaar|done|finished/, text: (name, device, status, shop) => `Hi ${name}, good news!\n\nYour *${device}* is ready for collection at *${shop}*.\n\nPlease bring ID. See you soon!`, af: (name, device, status, shop) => `Hi ${name}, jou *${device}* is gereed vir afhaal by *${shop}*. Sien jou!` },
  { priority: 33, label: 'Waiting on parts', re: /parts|onderdeel|waiting|order|still waiting|wanneer|delay|late/, text: (name, device) => `Hi ${name}, we are still waiting on the part for your *${device}*.\n\nI will WhatsApp the moment it arrives. Thanks for your patience.`, af: (name) => `Hi ${name}, ons wag nog op die onderdeel. Ek stuur 'n boodskap sodra dit hier is.` },
  { priority: 32, label: 'Delivery / courier', re: /delivery|courier|ship|post|collect from|home delivery/, text: (name, device, status, shop) => `Hi ${name}, we can arrange collection or delivery for your *${device}* from *${shop}*.\n\nLet me know your area and preferred time.`, af: (name) => `Hi ${name}, ons kan aflewering reël. Laat weet jou area.` },
  { priority: 30, label: 'Quote / price', re: /quote|price|cost|how much|kwotasie|prys|amount|cheaper|discount|negotiate/, text: (name, device) => `Hi ${name}, thanks for the enquiry.\n\nI can prepare a quote for your *${device}*. Can you tell me a bit more about the issue so I can give an accurate price?`, af: (name, device) => `Hi ${name}, ek kan 'n kwotasie vir jou *${device}* voorberei. Vertel my meer van die probleem?` },
  { priority: 28, label: 'Quote approved', re: /approve|go ahead|proceed|yes please|ok go|accept quote/, text: (name, device) => `Hi ${name}, perfect — we will go ahead with the repair on your *${device}*.\n\nI will keep you updated on progress.`, af: (name) => `Hi ${name}, ons gaan voort met die herstel. Ek hou jou op hoogte.` },
  { priority: 25, label: 'Payment details', re: /pay|payment|invoice|faktuur|ef t|bank|account|balance|plan|instalment|statement/, text: (name, device, status, shop, company) => `Hi ${name}, here are the payment details.\n\nBank: ${company.bankName || 'see invoice'}\nAccount: ${company.accountNumber || 'on the PDF'}\n\nPlease use the invoice number as reference. Thank you!`, af: (name) => `Hi ${name}, hier is die betalingsbesonderhede. Gebruik die faktuurnommer as verwysing. Dankie!` },
  { priority: 22, label: 'Payment confirmed', re: /paid|payment sent|eft done|transferred|proof of payment|pop|I paid|already paid/, text: (name, device) => `Hi ${name}, thank you for the payment on your *${device}*.\n\nI will confirm it on our side and update the job / invoice. Anything else you need?`, af: (name) => `Hi ${name}, dankie vir die betaling. Ek bevestig dit en werk die werkkaart by.` },
  { priority: 20, label: 'Hours / location', re: /hours|open|close|where|address|location|ure|oop|adres|delivery|home visit|call.?out|come to/, text: (name, device, status, shop, company) => `Hi ${name}, *${shop}* is open Monday to Friday 08:30–17:00, Saturday 09:00–13:00.\n\nAddress: ${company.address || 'see our profile'}.\n\nWe also do drop-offs and can arrange collection if needed.`, af: (name) => `Hi ${name}, ons is oop Ma-Vr 08:30–17:00, Saterdag 09:00–13:00.` },
  { priority: 18, label: 'Cancel / refund', re: /cancel|refund|money back|stop the repair|don't want|not interested anymore/, text: (name, device) => `Hi ${name}, understood. If you want to cancel the repair on your *${device}*, please let me know and we will arrange the next steps (parts already ordered may have a restocking fee).`, af: (name) => `Hi ${name}, ek verstaan. As jy wil kanselleer, laat weet sodat ons die volgende stappe kan reël.` },
  { priority: 16, label: 'ETA / how long', re: /how long|eta|when ready|turnaround|how soon|kl aar wanneer/, text: (name, device) => `Hi ${name}, typical turnaround on your *${device}* is 1–3 days once parts are in. I will keep you updated with progress.`, af: (name) => `Hi ${name}, tipies 1–3 dae sodra die onderdele hier is. Ek hou jou op hoogte.` },
  { priority: 15, label: 'Laptop / PC / tablet', re: /laptop|pc|tablet|ipad|keyboard|overheating|fan|hard drive|ssd/, text: (name, device) => `Hi ${name}, we can help with the issue on your *${device}* (laptop/PC/tablet).\n\nWould you like to book a drop-off or get a quote first?`, af: (name) => `Hi ${name}, ons kan help met die herstel. Wil jy 'n afspraak maak?` },
  { priority: 12, label: 'Photo of damage', re: /photo|picture|image|send pic|damage photo/, text: (name, device) => `Hi ${name}, please send a clear photo of the damage on your *${device}* so I can give a better idea of the repair.\n\nThanks!`, af: (name) => `Hi ${name}, stuur asseblief 'n foto van die skade.` },
  { priority: 10, label: 'Rush / same-day', re: /rush|urgent|same.?day|asap|today|quick/, text: (name, device) => `Hi ${name}, for same-day or rush on your *${device}* please drop it off before 11:00 and we will do our best.\n\nLet me know when you are coming.`, af: (name) => `Hi ${name}, vir dieselfde dag, bring dit voor 11:00.` },
  { priority: 9, label: 'Unlock / PIN / pattern', re: /unlock|pin code|pattern|forgot pin|locked|password forgotten/, text: (name, device) => `Hi ${name}, we can help with unlock / PIN / pattern issues on your *${device}* in many cases.\n\nBring proof of ownership and we will assess.`, af: (name) => `Hi ${name}, ons kan help met unlock of PIN. Bring bewys van eienaarskap.` },
  { priority: 8, label: 'Trade-in', re: /trade.?in|sell|buy my|old phone/, text: (name, device) => `Hi ${name}, we do trade-ins. Bring your *${device}* in for a valuation.\n\nCondition and model will determine the offer.`, af: (name) => `Hi ${name}, ons doen inruil. Bring dit in vir 'n waardasie.` },
  { priority: 7, label: 'Insurance', re: /insurance|claim|cover|policy/, text: (name, device) => `Hi ${name}, we can assist with insurance claims on your *${device}*.\n\nBring the device and any claim number / documents you have.`, af: (name) => `Hi ${name}, ons kan help met versekerings eise.` },
  { priority: 5, label: 'After hours / power', re: /after hours|load shedding|power|electricity|closed|holiday|public holiday/, text: (name) => `Hi ${name}, we are closed now but I will reply first thing in the morning.\n\nFor urgent same-day, please drop off before 11:00.`, af: (name) => `Hi ${name}, ons is toe, maar ek antwoord môreoggend.` },
  { priority: 4, label: 'Thanks / review', re: /thanks|thank you|review|rating|star|stop|opt.?out|unsubscribe/, text: (name, device) => `Hi ${name}, thanks so much! If you have a moment, a quick Google review helps us a lot.\n\nGlad we could help with your *${device}*.`, af: (name) => `Hi ${name}, dankie! 'n Google review sal baie help.` },
  { priority: 3, label: 'Turnaround / backup', re: /how long|turnaround|when ready|backup|data|imei|stolen|technician|tech/, text: (name, device) => `Hi ${name}, typical turnaround is 1–3 days depending on parts. We always recommend a backup first.\n\nI will keep you posted on your *${device}*.`, af: (name) => `Hi ${name}, tipies 1–3 dae. Ons beveel 'n backup aan.` },
  { priority: 2, label: 'Greeting', re: /hello|hi|hey|good morning|good afternoon|howzit|sawubona|molo/, text: (name, device, status, shop) => `Hi ${name}, hope you are well.\n\nHow can *${shop}* help you today?`, af: (name) => `Hi ${name}, hoe kan ek help vandag?` },
]

export function suggestInboundReplies({ message = '', client = {}, company = {}, job, invoice } = {}) {
  const text = String(message || '').toLowerCase()
  const name = clientName(client)
  const shop = shopName(company)
  const device = deviceLabel(job)
  const status = job?.status ? String(job.status).replace(/_/g, ' ') : 'in progress'

  const matches = INBOUND_PATTERNS
    .filter((p) => p.re.test(text))
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 6) // top matches

  const replies = matches.map((p) => ({
    label: p.label,
    text: p.text(name, device, status, shop, company),
    af: p.af ? p.af(name, device, status, shop, company) : undefined,
  }))

  // Fallback if nothing matched
  if (replies.length === 0) {
    replies.push({
      label: 'General',
      text: `Hi ${name}, thanks for the message.\n\nHow can I help you at *${shop}* today?`,
      af: `Hi ${name}, dankie vir die boodskap. Hoe kan ek help?`,
    })
  }

  return replies.map((r) => ({
    ...r,
    wa: waLink(client.phone || client.mobile || '', r.text),
    waAf: r.af ? waLink(client.phone || client.mobile || '', r.af) : '',
  }))
}

export function openWhatsApp(phone, text) {
  const url = waLink(phone, text)
  if (url && typeof window !== 'undefined') window.open(url, '_blank')
  return url
}
