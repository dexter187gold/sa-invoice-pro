## 6.88.0

### Added
- WhatsApp Inbox: one-tap **Send Cloud** on every suggestion (uses Meta Cloud API when credentials are configured; falls back cleanly).
- Extra inbound patterns: invoice/account query, parts ordered / ETA, cancel or reschedule.
- Cloud status note in Inbox header area.

### Improved
- ZA desk tone kept short, practical, *bold* key points, clear next step.
- Version alignment across package.json, config.js, version.json, README, CHANGELOG.

### Notes
- Paste client WhatsApp in Inbox → Smart Suggest (AI) or Patterns only → Send Cloud or open wa.me. AI requires cloud sign-in; patterns work offline. Phone in message can auto-fill client.
- App version **6.88.0**.

## 6.87.0

### Added
- WhatsApp Inbox extra patterns: quote accepted, bringing it in / drop-off, payment link request, stronger ready-for-collection.
- Inbox phone auto-match: scans pasted message for a SA number and pre-selects a matching client when found.

### Improved
- ZA desk tone kept short, practical, *bold* key points, clear next step.
- Version alignment across package.json, config.js, version.json, README, CHANGELOG.

### Notes
- Paste client WhatsApp in Inbox → Smart Suggest (AI) or Patterns only. AI requires cloud sign-in; patterns work offline. Phone in message can auto-fill client.
- App version **6.87.0**.

## 6.86.0

### Added
- WhatsApp Inbox AI Smart Suggest: when signed in to cloud, generates a polished ZA-tone reply (prioritised) from the pasted inbound message, using job/client context. Patterns remain as secondary options.
- Expanded inbound patterns: data recovery, software/update/stuck, warranty claims, parts/stock, deposit, iPhone-specific, Samsung-specific, load-shedding.
- Optional job/ticket selector in Inbox for richer context.

### Improved
- ZA desk tone: short practical replies, *bold* key points, clear next-step endings.
- Version alignment across package.json, config.js, version.json, README, CHANGELOG.

### Notes
- Paste client WhatsApp in Inbox → Smart Suggest (AI) or Patterns only. AI requires cloud sign-in; patterns work offline.
- App version **6.86.0**.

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
