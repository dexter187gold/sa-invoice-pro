# Frontend product screenshots and advertising capture standard

**Owner:** ChatGPT frontend  
**Repository:** `dexter187gold/sa-invoice-pro`

## 1. Source-of-truth rule

Advertising screenshots must be captured from the actual running SA Invoice Pro application. Concept art, illustrative mockups and AI-generated scenes may be used as separate campaign artwork, but must never be represented as live product screenshots.

## 2. Capture targets

Capture and maintain, as the relevant features become stable:

- Android/mobile: key workflows and app screens at representative phone sizes.
- Tablet/adaptive: important layouts at intermediate and resized widths.
- Desktop: dashboard, invoice/quote editor, job cards, client portal, reports and settings at common desktop viewport sizes.
- Client portal: customer-facing screens using safe demonstration accounts/data.

## 3. Data protection

- Use seeded demonstration company, client, invoice and payment data only.
- Never capture real customer names, phone numbers, email addresses, physical addresses, bank details, access tokens, licence keys, QR codes containing secrets or private messages.
- Inspect each image before committing it.
- Keep test accounts and screenshots separate from production customer data.

## 4. Traceability

Each capture batch must record:
- App version.
- Git commit SHA.
- Device/emulator or browser and viewport dimensions.
- Capture date.
- Feature/screen represented.
- Whether the screen is released, preview, or work-in-progress.

Do not describe a preview or work-in-progress screen as a released feature.

## 5. Repository layout

Use this structure as assets are produced:

```text
marketing/
  screenshots/
    android/
    tablet/
    desktop/
    client-portal/
  campaigns/
    hero-banners/
    social-media/
    product-features/
    promotional-assets/
  README.md
```

Keep screenshots in a practical format and resolution; avoid committing duplicate exports or unnecessarily huge files. Add a short index describing each image and its source commit.

## 6. Capture workflow

1. Start the exact build/commit intended for capture.
2. Seed or sign into a dedicated demo account with synthetic data.
3. Set the target viewport/device and capture the real UI.
4. Review crop, legibility, contrast, layout and privacy.
5. Record metadata and source commit.
6. Commit the capture with a `chatgptfrontend:` subject.
7. Use the verified capture in separate campaign compositions; label campaign artwork separately from raw product captures.

Desktop screenshots must be generated from a desktop browser, automated browser viewport or CI capture. The owner must not be asked to provide a desktop screenshot from an Android phone.

## 7. Accuracy and release integrity

- Never fabricate metrics, ratings, payment states, customer endorsements or feature availability.
- Never show a UI state that the shipped app cannot reproduce.
- If a screen depends on a backend contract that is not yet implemented, do not market it as working.
- Re-capture after material UI changes and keep the older image only when it remains useful for historical/versioned campaign records.
