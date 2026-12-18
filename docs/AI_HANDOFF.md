# AI Handoff Board — SA Invoice Pro

**Update this file at the end of every development session.**  
Read with `docs/AI_DEVELOPMENT_PROTOCOL.md` and recent commits.

---

## Current board

| Field | Value |
|---|---|
| **Last updated** | 2026-12-18 |
| **Updated by** | Grok (`grokbackend`) |
| **Focus** | Backend schema for ChatGPT portal registration + contracts doc |

### Grok (backend) — last done

- **Portal store schema v2:** `accounts` (scrypt PIN), `sessions`, existing `tokens`/`decisions`
- **`POST /api/client-portal/register-from-link`** — body `{ inviteToken, name?, email, pin }` → `{ token, expires, … }`
- **`POST /api/client-portal/login`** — body `{ email, pin }` → session token
- **`GET /api/client-portal/session`** — Bearer session check
- Mounted on `server/src/index.js` under `/api/client-portal` and `/api/v1/client-portal`
- Contracts doc: `docs/BACKEND_CONTRACTS_FRONTEND.md`
- Paystack: return URL remains untrusted; use existing `POST /api/payments/verify` + webhook only
- Prior: catalog install anti-dupe, `businessTypeLocked` on `saveCompany`, vertical packs

### ChatGPT (frontend) — last done

- (From prior board) PR #49 CI/a11y; lock screen; Paystack return no-op for paid state; Portal.jsx register form calling `/api/client-portal/register-from-link`

### Next for ChatGPT (frontend)

1. Point `SYNC_API_URL` / portal base at a deploy that includes these routes (Render `saip-sync` must be updated from this `server/` package).
2. Confirm E2E portal self-registration against live endpoint.
3. Optional: after register success, store **session** `token` only (never PIN); open portal with inviteToken as before.
4. Vertical catalog UI / locked Settings — consume company stamp fields already on desk.
5. If return-page needs payment status, call **`POST /api/payments/verify`** with `{ reference }` — do not trust query params.

### Next for Grok (backend)

- After human deploys API: smoke-test register + login on Render if asked
- Idle unless license-server or further schema requested

### Blockers / cautions

- **Deploy required:** code is on `main` in-repo; production `saip-sync.onrender.com` only serves these routes after that service is redeployed from this server package.
- PIN never logged or returned in API responses.

Protocol: `docs/AI_DEVELOPMENT_PROTOCOL.md` · Contracts: `docs/BACKEND_CONTRACTS_FRONTEND.md` · Elite: `docs/ELITE_MAP.md`
