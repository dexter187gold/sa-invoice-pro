# SA Invoice Pro — Independent Platform Architecture

Status: Accepted foundation decision
Branch: independent-platform-foundation
Production impact: None. This branch is not connected to production deployment.

## Product boundary

SA Invoice Pro will ship as three independently executable editions:

1. Windows desktop: native Windows application using .NET / WinUI 3.
2. Android: native Android application using Kotlin and Jetpack Compose.
3. Web: the existing React/Vite PWA, maintained as a separate web edition.

The Windows and Android applications must not load, embed, or depend on the PWA to render their user interfaces. They must not require a browser installation, PWA installation, or a running web edition.

The PWA remains a supported product edition, not a runtime dependency for native editions.

## Shared contracts, independent implementations

The editions share versioned, platform-neutral business contracts and conformance fixtures. Native UI, persistence, device integration, packaging, and release pipelines remain platform-specific.

- Windows: native UI, local encrypted SQLite database, Windows file/print integration, Windows installer.
- Android: native Compose UI, local encrypted SQLite database, Android Keystore-protected keys, Android file/share/notification integration, APK and AAB.
- PWA: browser UI, IndexedDB, service-worker caching, browser-supported file/print integration.

Business calculations that must agree across platforms are specified by shared contract fixtures and tested for equivalent results. Do not make one platform's UI bundle the source of truth for another platform.

## Data ownership and offline operation

Cloud data is authoritative. Each client maintains an encrypted local working copy and a durable outbound change queue.

- Reads and writes to local working data must remain available offline.
- A locally accepted change is marked pending until the cloud acknowledges it.
- Each mutation carries a globally unique operation ID, entity ID, base server revision, client/device ID, and client timestamp.
- The server validates authorization and current revision, applies idempotently, and returns the authoritative revision.
- Reconnect performs pull, push, acknowledgement, and reconciliation.
- Conflicts must be surfaced or resolved by documented entity-specific rules. Never silently overwrite invoices, payments, customer records, or stock movements.
- Cloud backup/synchronisation is required for cross-device continuity, but loss of connectivity must not block local work.
- Export and restore must remain available independently of the sync service.

## Optional Android Local Server Mode

This is an optional local-network relay/sync endpoint hosted by an owner-controlled Android device. It is not the authoritative cloud database and must not become a single point of failure.

- Disabled by default and explicitly enabled by the owner.
- Bound to the local network only by default; no public listener by default.
- Authenticated pairing, device revocation, encrypted transport, and per-workspace authorization are mandatory.
- It may relay or temporarily queue sync traffic for trusted devices.
- It must not expose Android local database files or bypass cloud authorization.
- Public access requires a separately reviewed secure tunnel and operational controls; it is not part of the initial foundation.

## Cloud and production boundaries

Existing production services remain unchanged during foundation work:

- Cloudflare Pages production deployment.
- Existing Render sync and licensing services.
- Existing Workers / client portal integrations.
- Existing production database and customer data.

No production deploy, schema migration, environment-variable change, DNS change, secret rotation, or service reconfiguration is permitted as part of this foundation branch.

The existing cloud API is inspected before any adapter or migration is implemented. New native clients use a versioned API adapter and backward-compatible endpoints. Any required server changes are proposed separately and deployed only after tests and explicit approval.

## Licensing

Offline licence verification uses signed, locally verifiable licence material and a bounded grace policy. Online activation, entitlement changes, device registration, revocation, and renewal remain server-authoritative. No signing secret is embedded in a client.

## Repository direction

Suggested future layout (introduce incrementally after auditing the current repository):

```text
apps/
  web/                 # existing React/Vite web edition, moved only in a separately tested change
  windows/             # native .NET / WinUI 3 desktop edition
  android/             # native Kotlin / Jetpack Compose edition
packages/
  contracts/           # versioned schemas, API contracts, conformance fixtures
  test-fixtures/       # cross-platform calculation and sync fixtures
services/
  sync-adapter/        # only if a separately approved server change is required
docs/
  platform-independence/
```

Do not perform a large repository restructure before the current app build, tests, data model, and deployment paths have been inventoried.

## Non-goals for this foundation

- No replacement of the current production PWA.
- No immediate rewrite of existing business features.
- No live Android-hosted production server.
- No cloud database migration.
- No changes to production licensing or billing.
- No claim that a native build is complete until it is packaged and tested on its target OS.
