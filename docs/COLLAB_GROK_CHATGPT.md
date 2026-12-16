# Collaboration split — Grok (backend) · ChatGPT (frontend)

**Owner rule (from 16 December 2026):** work is split so commits show who did what.

| Agent | Scope | Commit title prefix |
|-------|--------|---------------------|
| **Grok** | Backend: data layer, license/trial, access control, vertical lock persistence, APIs, workers, sync, server, DB | `grokbackend:` |
| **ChatGPT** | Frontend: CSS, layout, accessibility, Android UX, gestures, screenshots/ads assets, visual identity | `chatgptfrontend:` |

## How each agent tracks the other

1. Read recent commits on `main` filtered by prefix.  
2. Do **not** rewrite the other agent’s last changes without a clear reason.  
3. If a feature needs both sides, Grok lands data/API first (`grokbackend:`), then ChatGPT wires UI (`chatgptfrontend:`), or the reverse when UI-only is safe.  
4. Shared contracts (field names, events) live in small docs or `src/lib/*` comments — keep names stable.

## Backend contracts ChatGPT can rely on

| Concern | Source of truth |
|---------|-----------------|
| Trial length | `ALPHA_TRIAL_DAYS` in `src/lib/license.js` (7) |
| Path access | `src/lib/accessControl.js` |
| Business type pack data | `src/verticals/packs.js` |
| Type lock flag | `company.businessTypeLocked` + `localStorage sa_business_type_locked` |
| Apply/lock helpers | `src/verticals/applyVertical.js`, `src/lib/companyVerticalLock.js` |
| Guard API | `src/lib/businessTypeLockBackend.js` |

## Frontend ownership (ChatGPT)

- Visual identity (keep current brand mark and emerald desk feel)
- Mobile + desktop CSS, type scale, contrast, a11y
- Android permissions / gestures / lock-screen related UX
- Marketing screenshots committed under a clear folder when capturing

## Grok ownership (this agent)

- IndexedDB / OPFS / restore / trial / license validation
- Company payload fields and lock enforcement
- License server and admin APIs when touched
- Webhooks, sync, seats, POPIA data operations
- No drive-by CSS or page redesign commits under `grokbackend:`

## Example commit subjects

```
grokbackend: enforce businessTypeLocked on company put
chatgptfrontend: a11y focus rings and 16px body on mobile setup
```


## Shared operating protocol

The detailed two-way workflow is now defined in [`AI_DEVELOPMENT_PROTOCOL.md`](AI_DEVELOPMENT_PROTOCOL.md). Both agents must read it before work. The supporting handover, verified API contract register, integration status, test status, Android accessibility standard and screenshot-capture rules are:

- [`AI_HANDOVER.md`](AI_HANDOVER.md)
- [`API_CONTRACTS.md`](API_CONTRACTS.md)
- [`INTEGRATION_STATUS.md`](INTEGRATION_STATUS.md)
- [`TEST_STATUS.md`](TEST_STATUS.md)
- [`FRONTEND_ACCESSIBILITY_ANDROID.md`](FRONTEND_ACCESSIBILITY_ANDROID.md)
- [`FRONTEND_MARKETING_CAPTURE.md`](FRONTEND_MARKETING_CAPTURE.md)

GitHub commits and pull-request comments are the handover channel. Each agent must inspect the other agent's latest commits before touching shared areas and acknowledge cross-layer handovers in the PR conversation.
