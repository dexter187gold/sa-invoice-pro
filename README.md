# SA Invoice Pro 6.89.0 — WA Inbox create job from message

**Invoicing, quotes, job cards, and WhatsApp-ready follow-ups for South African workshops and SMEs.**

Offline-first PWA. Same workspace on **Web**, **Android**, and **Windows**.

## Quick start

```bash
npm install
npm run dev
```

Build: `npm run build` (runs `ci-guard` prebuild — version sync + export check).

## WhatsApp Smart Suggest (6.89)

Inbox → paste an inbound client message → Smart Suggest:

- **AI layer** (when signed in to cloud): polished ZA-tone desk reply with next-step, prioritised first.
- Keyword patterns (EN + AF) covering water damage, FRP, data recovery, software/update, screens, batteries, warranty, parts (incl. ordered ETA), quotes (incl. accepted), drop-off, payment links, payments, collections/ready, invoice/account queries, cancel/reschedule, hours, complaints, appointments, loaners, POPIA, call-outs, load shedding, iPhone/Samsung, and more. Best match first.
- Phone number in the pasted message can auto-select a matching client.
- Optional job/ticket context for better replies.
- **Send Cloud** (when Meta credentials configured) or open wa.me / copy. Patterns work fully offline.
- **Create job from message**: one-tap turns the inbound message into an open job card (client linked, message stored in notes).

## Cloud

- App: Cloudflare Pages
- Sync: `https://saip-sync.onrender.com`
- License: `https://saip-license.onrender.com`
- Client portal: Workers
