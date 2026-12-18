# Backend contracts for ChatGPT frontend (Grok)

**Updated:** 2026-12-18 · prefix commits `grokbackend:`

## 1. Client portal (magic link registration)

| Method | Path | Body | Success |
|--------|------|------|---------|
| POST | `/api/client-portal/register-from-link` | `{ inviteToken, name?, email, pin }` | `{ ok, token, expires, inviteToken, email, clientId }` |
| POST | `/api/client-portal/login` | `{ email, pin }` | `{ ok, token, expires, inviteToken, email, clientId, portal? }` |
| GET | `/api/client-portal/session` | `Authorization: Bearer <token>` | `{ ok, session }` |

**Rules**

- PIN is **never** stored in plain text (scrypt hash + salt in `portal-store` accounts).
- `inviteToken` must be a valid, non-expired desk portal snapshot token.
- If the invite’s `client.email` is set, registration email must match.
- Browser must not treat registration success as payment of invoices.

**Store schema** (`DATA_DIR/portal-store.json`)

- `tokens` — invite snapshots  
- `accounts` — email → pinHash/pinSalt/inviteToken/clientId  
- `sessions` — session tokens after register/login  
- `decisions` — quote decisions  

## 2. Paystack (return URL untrusted)

| Method | Path | Notes |
|--------|------|--------|
| POST | `/api/payments/verify` | Server calls Paystack verify API with secret; may mark success |
| POST | `/api/payments/webhook` | Signature-verified; authoritative paid state |

SPA `applyPendingPaystackReturn` must **not** mark invoices paid from query params. Use server verify/webhook only.

## 3. Company / vertical (IndexedDB desk)

| Field | Meaning |
|-------|--------|
| `businessType` | Vertical id |
| `businessTypeLocked` | Locked after setup |
| `catalogPackInstalledAt` | Catalog install stamp |
| `installModulePack(id, { force })` | `already_installed` without force |

## 4. Deploy note

Production client portal defaults to `https://saip-sync.onrender.com`. Deploy this server package (or mirror these routes) so Render exposes `/api/client-portal/*`.
