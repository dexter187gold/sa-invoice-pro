# Independent Platform Foundation — Delivery Checklist

This checklist is intentionally staged. Items are not complete until evidence is recorded.

## Stage 0 — Protect and inventory production

- [ ] Record current main commit and production deployment identifiers.
- [ ] Confirm production Pages project and deployment branch.
- [ ] Inventory Render sync and licence service contracts without changing them.
- [ ] Inventory Workers, client portal, authentication, billing, and webhook dependencies.
- [ ] Inventory existing local storage, backup/restore, invoice numbering, and PDF generation.
- [ ] Capture current unit, E2E, export, version, and production build baselines.
- [ ] Confirm no production service is configured to deploy from this foundation branch.

## Stage 1 — Contract foundation

- [x] Record approved independent-platform architecture.
- [x] Define version 1 sync mutation and acknowledgement requirements.
- [x] Define financial conflict-safety rules.
- [ ] Map existing business entities to versioned contracts.
- [ ] Define API capability/version negotiation.
- [ ] Create shared calculation and serialization conformance fixtures.

## Stage 2 — Native application shells

- [ ] Create native Windows solution using .NET / WinUI 3.
- [ ] Create native Android project using Kotlin / Jetpack Compose.
- [ ] Verify neither native app loads the PWA or depends on a browser runtime.
- [ ] Add platform-specific build and test workflows.
- [ ] Add local database migrations and encrypted storage.
- [ ] Add platform-specific backup/export adapters.

## Stage 3 — Offline and cloud sync

- [ ] Implement durable local mutation queue.
- [ ] Implement authenticated sync adapter against the inspected existing API.
- [ ] Implement idempotency and revision checks.
- [ ] Implement conflict review UI.
- [ ] Implement device registration and revocation.
- [ ] Test offline restart, partial failure, retry, and recovery.

## Stage 4 — Optional Android Local Server Mode

- [ ] Define threat model and owner consent flow.
- [ ] Implement opt-in local-network listener.
- [ ] Implement authenticated device pairing and revocation.
- [ ] Keep it disabled by default.
- [ ] Test network isolation and service shutdown.

## Stage 5 — Release readiness

- [ ] Windows signed installer and clean-machine install test.
- [ ] Android signed APK/AAB and supported Android version tests.
- [ ] PWA regression and offline tests.
- [ ] Cross-platform contract/conformance suite passes.
- [ ] Security review and backup/restore drill.
- [ ] Release notes and rollback plan approved.

## Production safety gate

No merge to the production branch and no production deployment until the user explicitly approves the release. Foundation branch changes are development-only.
