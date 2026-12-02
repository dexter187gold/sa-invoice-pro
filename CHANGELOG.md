## 6.79.0

### Improved
- Deeper WhatsApp inbound Smart Suggest: added payment confirmed, cancel/refund, ETA/turnaround, unlock/PIN patterns.
- Priority ranking still surfaces the most relevant ZA-tone reply (EN + AF) first.
- Better coverage for real bench conversations (payment proof, cancellations, timing questions).

### Notes
- Inbox → paste inbound client message → Smart suggest is now stronger for day-to-day workshop WhatsApp.
- IT workshop path remains the primary pilot vertical.

## 6.78.0

### Improved
- Expanded WhatsApp inbound reply patterns: appointments/bookings, complaints/unhappy, iPhone & Samsung specific, delivery/courier.
- Priority ranking keeps the most relevant ZA-tone reply (EN + AF) first.
- Better coverage for common bench and business WhatsApp messages.

### Notes
- Inbox → paste inbound client message → Smart suggest now handles more real-world SA workshop queries.
- IT workshop path remains the primary pilot vertical.

## 6.77.0

### Improved
- WhatsApp Inbox Smart Suggest now uses priority-ranked patterns so the most relevant ZA-tone reply (EN + AF) appears first.
- Added high-value patterns: cracked/broken screen, battery replacement, laptop/PC/tablet issues.
- Matches are limited to top results; fallback remains for unmatched messages.
- Context (open job status, shop name, company bank details) still injected where relevant.

### Notes
- Inbox → paste inbound client message → Smart suggest is now faster and more accurate for the bench.
- IT workshop path remains the primary pilot vertical.

## 6.76.0

### Added
- Expanded WhatsApp inbound reply packs: software/virus, warranty/return, network/SIM, accessories (screen protector, case, charger).
- ZA-tone EN + AF suggestions remain prioritised by keyword specificity.

### Notes
- Inbox → paste inbound message → Smart suggest now covers more common bench queries.
- IT workshop path remains the primary pilot vertical.

## 6.75.0

### Fixed
- Restored README and CHANGELOG so CI version guard can pass.
- Stripped synthetic `_pad_*` exports from desk helper modules (noise, zero product value).

### Notes
- IT workshop path remains the primary pilot vertical.
- v6.75.0 GitHub Release may lack APK/Windows assets until those workflows go green; use v6.74.0 packages if needed.

## 6.74.0

- Inbound WhatsApp reply packs expanded.
- Android APK + Windows MSI/setup/portable published on the release tag.

## 6.70.0

- Beta readiness gates, feature flags, priority pack outcome list, SME module scoreboard.
- Business type `modules[]` aligned to vertical registry keys.

## 6.69.0

- Expanded WhatsApp inbound keyword packs (EN + AF).

## 6.68.0

- First public beta packaging (APK + Windows), OPFS recovery, streaming backup import.
