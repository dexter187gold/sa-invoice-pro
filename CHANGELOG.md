## 6.80.0

### Added
- WhatsApp inbound Smart Suggest: invoice PDF/statement, loaner/swap, deposit, on-site call-out, load-shedding pickup, job-card reference, POPIA/privacy, collection overdue nudge.
- `collectionOverdueNudge()` helper for ready jobs sitting too long.

### Fixed (build hygiene note)
- Historical Cloudflare failure (Invoices importing `buildOverdueReminder` / `toWaNumber` from `sla.js`) is resolved on main: those symbols live in `share.js` and are re-exported from `sla.js` for compatibility. Prebuild `ci-guard` + export-check blocks regressions.

### Notes
- Paste inbound client WhatsApp in Inbox → Smart suggest covers more SA bench scenarios.
- App version **6.80.0**.

## 6.79.0

### Improved
- Deeper WhatsApp inbound Smart Suggest: payment confirmed, cancel/refund, ETA/turnaround, unlock/PIN patterns.
- Priority ranking surfaces the most relevant ZA-tone reply (EN + AF) first.

## 6.78.0

### Improved
- Expanded WhatsApp inbound patterns: appointments, complaints, iPhone & Samsung specific, delivery/courier.
