# SA Invoice Pro 6.87.0 — WA inbox extra patterns + phone auto-match

**Invoicing, quotes, job cards, and WhatsApp-ready follow-ups for South African workshops and SMEs.**

Offline-first PWA. Same workspace on **Web**, **Android**, and **Windows**.

## Quick start

```bash
npm install
npm run dev
```

Build: `npm run build` (runs `ci-guard` prebuild — version sync + export check).

## WhatsApp Smart Suggest (6.87)

Inbox → paste an inbound client message → Smart Suggest:

- **AI layer** (when signed in to cloud): polished ZA-tone desk reply with next-step, prioritised first.
- Keyword patterns (EN + AF) covering water damage, FRP, data recovery, software/update, screens, batteries, warranty, parts, quotes (incl. accepted), drop-off, payment links, payments, collections/ready, hours, complaints, appointments, loaners, POPIA, call-outs, load shedding, iPhone/Samsung, and more. Best match first.
- Phone number in the pasted message can auto-select a matching client.
- Optional job/ticket context for better replies.
- Open wa.me pre-filled or copy text. Patterns work fully offline.

## Cloud

- App: Cloudflare Pages
- Sync: `https://saip-sync.onrender.com`
- License: `https://saip-license.onrender.com`
- Client portal: Workers
