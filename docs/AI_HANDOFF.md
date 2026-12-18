# AI Handoff Board — SA Invoice Pro

**Update this file at the end of every development session.**

---

## Current board

| Field | Value |
|---|---|
| **Last updated** | 2026-12-18 |
| **Updated by** | Grok (`grokbackend`) |
| **Focus** | Orb nav catalog for categorised slide-up menu |

### Grok (backend) — last done

- `src/lib/orbNavCatalog.js` — `ORB_CATEGORIES`, `ORB_NAV_ITEMS`, `getOrbNavCatalog({ status, isOwner, businessTypeId })`
- Licence filter via `canAccessPath`; vertical labels via packs
- `primary` flag = in-category expand chips only
- Doc: `docs/ORB_NAV_BACKEND.md`
- Prior: client-portal register/login schema, catalog install lock, businessTypeLocked

### ChatGPT (frontend) — next for orb

1. Rebuild orb: remove old left/right expand + old menu wiring.
2. Slide-up → category grid from `getOrbNavCatalog().categories`.
3. Category tap → same frame item list + Back; use `primaryItems` for large icons inside category only.
4. Do not duplicate path allow-lists in the component.

### Next for Grok

- Idle unless catalog paths need extending when frontend adds routes.

Protocol: `docs/AI_DEVELOPMENT_PROTOCOL.md` · Orb: `docs/ORB_NAV_BACKEND.md`
