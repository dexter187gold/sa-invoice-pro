# SA Invoice Pro Sync Contract v1

Status: Foundation specification — implementation pending
Authority: Cloud service is authoritative; clients keep encrypted offline working copies.

## Required mutation envelope

Every client-originated mutation must carry:

| Field | Meaning |
|---|---|
| `schemaVersion` | Contract version, initially `1` |
| `operationId` | UUID generated once and reused for every retry |
| `workspaceId` | Authorized business workspace |
| `entityType` | Allow-listed entity name |
| `entityId` | Stable entity identifier |
| `operation` | Create, update, or delete intent |
| `baseRevision` | Last cloud revision known to the client |
| `clientId` | Registered installation identifier |
| `occurredAt` | Client timestamp for audit context, not trusted ordering |
| `payload` | Validated entity-specific change |

The server must derive the user and permissions from the authenticated session. It must never trust a user ID, role, plan, price, payment status, or workspace membership asserted only by the client.

## Acknowledgement

A successful acknowledgement returns the operation ID, entity ID, authoritative server revision, server timestamp, and canonical entity state (or a safe delta). The client removes an outbound queue item only after validating the matching acknowledgement.

Retries are at-least-once. The server must make operation application idempotent using the operation ID scoped to the authenticated workspace.

## Conflict policy

- Invoice numbers: allocated/validated by the cloud; never resolve collisions by silently renumbering a committed invoice.
- Invoices and quotations: retain revision history; concurrent edits require explicit reconciliation.
- Payments and receipts: append-only financial events; corrections are reversal/adjustment events, not destructive overwrites.
- Customer/contact fields: field-level merge may be used only where explicitly defined; otherwise surface a conflict.
- Stock and cash movements: append-only events with server validation.
- Deletions: use tombstones and authorization checks; never infer deletion from a missing record in a partial sync response.

## Sync sequence

1. Authenticate and verify workspace access.
2. Pull changes after the last acknowledged server cursor.
3. Apply remote changes transactionally to the local database.
4. Push queued mutations in dependency-safe order.
5. Server validates permissions, schema, business invariants, and base revision.
6. Client stores acknowledgement and authoritative revision.
7. Conflicts are retained for user resolution; they are never discarded.
8. Persist the new sync cursor only after the local transaction commits.

## Security and reliability

- TLS for all cloud traffic.
- Device secrets protected by Windows DPAPI / platform credential storage or Android Keystore.
- Encrypt sensitive local databases and backups; document key recovery.
- Keep access tokens out of logs and crash reports.
- Apply workspace-level authorization on every server request.
- Use bounded retries with backoff and a durable queue.
- Handle clock skew; server revision/cursor is authoritative.
- Support schema evolution with backward-compatible readers and explicit minimum client versions.
- Provide user-visible sync state: Synced, Pending, Offline, Conflict, or Action required.

## Acceptance tests

- Create and edit an invoice while offline; restart the app; verify pending changes persist.
- Reconnect and verify the mutation is applied once despite retry.
- Two devices edit the same invoice; verify no silent data loss.
- Record a payment offline; verify it remains append-only and reconciles once.
- Revoke a device; verify subsequent cloud requests are rejected.
- Restore a backup into a clean installation and verify workspace integrity.
- Simulate partial sync failure; verify cursor and queue recovery.
