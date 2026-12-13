# SA Invoice Pro 6.83.0 — Smarter WA desk replies

**Invoicing, quotes, job cards, and WhatsApp-ready follow-ups for South African workshops and SMEs.**

Offline-first PWA. Same workspace on **Web**, **Android**, and **Windows**.

## Quick start

```bash
npm install
npm run dev
```

Build: `npm run build` (runs `ci-guard` prebuild — version sync + export check).

## WhatsApp Smart Suggest (6.83)

Inbox → paste an inbound client message → Smart suggest:

- **AI reply** (when signed into cloud) — polished ZA-tone desk reply generated from the message + open job/invoice context. Tighter rules: short, practical, *bold* key points, clear next step.
- Keyword patterns (EN + AF) covering water damage, FRP, screens, batteries, quotes, payments, collections, POPIA, loaners, call-outs, and more.

Falls back cleanly if AI is unavailable.

## Cloud

- App: Cloudflare Pages
- Sync: `https://saip-sync.onrender.com`
- License: `https://saip-license.onrender.com`
- Client portal: Workers
