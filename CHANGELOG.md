## 6.85.0

### Fixed
- Restored `src/lib/whatsappResponder.js` (was PLACEHOLDER — broke Inbox Smart Suggest + exports). Full ZA-tone inbound pattern pack (water damage, FRP, screen, battery, quote, payment, collection, hours, complaint, appointment, loaner, POPIA, call-out, general status + fallback).
- Version alignment across package.json, config.js, version.json, README, CHANGELOG.

### Notes
- Inbox → paste client WhatsApp message → ranked EN + AF suggestions → open wa.me or copy. Offline-first pure helpers.
- App version **6.85.0**.

## 6.83.0

### Improved
- WhatsApp Inbox Smart Suggest AI prompt: tighter desk-style rules (ZA tone, short practical replies, *bold* key points, explicit next-step, no fluff, respect open job/invoice context, optional Afrikaans when inbound is AF).
- Version alignment across package, config, version.json, README, CHANGELOG.

### Notes
- Paste inbound message in Inbox → Smart suggest now produces more natural, actionable WhatsApp replies when cloud AI is available.
- App version **6.83.0**.

## 6.82.0


### Improved
- WhatsApp Inbox Smart Suggest AI prompt: warmer ZA tone, better context use (job device + status, invoice), clearer rules for short practical replies with *bold* and next-step endings.
- Version alignment across package, config, version.json, README, CHANGELOG.

### Notes
- Paste inbound message in Inbox → Smart suggest now produces more natural desk-style WhatsApp replies when cloud AI is available.
- App version **6.82.0**.

## 6.81.0

### Added
- Inbox Smart Suggest now uses Cloudflare AI (when signed in) to generate a polished ZA-tone WhatsApp reply from the pasted inbound message, prioritised above keyword patterns.
- Pattern suggestions remain as fallback and secondary options (EN + AF).

### Notes
- Paste client WhatsApp in Inbox → Smart suggest → AI reply appears first when cloud login is active.
- App version **6.81.0**.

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
