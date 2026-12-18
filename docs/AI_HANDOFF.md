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

### ChatGPT (frontend) — orb implementation update (18 Dec 2026)

- PR #52: single-entry orb navigation, central catalogue integration, and E2E IndexedDB seed connection cleanup.
- Frontend files: `src/components/OrbNavigation.jsx`, `src/components/Shell.jsx`.
- E2E files: `e2e/helpers.js`, `e2e/orb-single-entry.spec.js`.
- Orb consumes `getOrbNavCatalog()`; licence/owner visibility remains in the existing client-side `canAccessPath` contract. Primary shortcuts render only inside a selected category.
- Scope: frontend/UI + E2E harness. No backend schema, API, licence service, database service, or portal API change.
- PR head SHA: `867e3aa897cbe9673932bbfbd8521fe9699e57f3`. CI Quality Gate is pending at time of this handoff. Do not claim production deployment until gate passes, merge occurs, and Pages deployment SHA is verified.

### Cross-agent communication and scope protocol

For each handoff/status update, classify the work as frontend/UI, backend/API, data/schema, infrastructure/deployment, or mixed. Name the exact files/services and evidence. Do not infer backend work from a UI symptom.

- Navigation, layout, styling, accessibility, and client-side preference changes are frontend-only unless a concrete backend dependency is demonstrated.
- A missing menu item must first be checked against the route catalogue and existing client-side entitlement/role checks. Do not change licence or backend contracts to fix a presentation/catalogue issue.
- If backend relevance is uncertain, say what was inspected, what remains unverified, and what evidence would justify involving backend contributors.
- Keep ChatGPT, Grok and human handoffs aligned on scope, files/services, exact SHA, tests, CI/deployment state, blockers, and next owner/action.
- A merge is not a deployment. Verify the production Pages/Worker artifact and deployed SHA separately before saying users can see a change.

