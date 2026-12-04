# SA Invoice Pro 6.80.0 — WhatsApp desk depth (PDF, loaner, call-out, POPIA)

**Invoicing, quotes, job cards, and WhatsApp-ready follow-ups for South African workshops and SMEs.**

Offline-first PWA. Same workspace on **Web**, **Android**, and **Windows**.

## Quick start

```bash
npm install
npm run dev
```

Build: `npm run build` (runs `ci-guard` prebuild — version sync + export check).

## WhatsApp Smart Suggest (6.80)

Inbox → paste an inbound client message → ranked ZA-tone replies (EN + AF), including:

- Invoice PDF / statement resend
- Loaner / swap phone
- Deposit before parts
- On-site / call-out
- Load-shedding pickup windows
- Job card reference lookup
- POPIA / privacy requests
- Collection overdue nudge for ready jobs

## Cloud

- App: Cloudflare Pages
- Sync: `https://saip-sync.onrender.com`
- License: `https://saip-license.onrender.com`
- Client portal: Workers
