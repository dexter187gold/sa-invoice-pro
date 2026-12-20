# SA Invoice Pro 6.85.0 — WA inbox responder restored

**Invoicing, quotes, job cards, and WhatsApp-ready follow-ups for South African workshops and SMEs.**

Offline-first PWA. Same workspace on **Web**, **Android**, and **Windows**.

## Quick start

```bash
npm install
npm run dev
```

Build: `npm run build` (runs `ci-guard` prebuild — version sync + export check).

## WhatsApp Smart Suggest (6.85)

Inbox → paste an inbound client message → Smart suggest:

- Keyword patterns (EN + AF) covering water damage, FRP, screens, batteries, quotes, payments, collections, POPIA, loaners, call-outs, hours, complaints, appointments, and more. Best match first.
- Fallback general reply if nothing matches.
- Open wa.me pre-filled or copy text.

Cloud AI polish (when signed in) can layer on top of these patterns.

## Cloud

- App: Cloudflare Pages
- Sync: `https://saip-sync.onrender.com`
- License: `https://saip-license.onrender.com`
- Client portal: Workers
