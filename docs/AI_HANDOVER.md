# SA Invoice Pro — AI development handover

**Last updated:** 16 December 2026  
**Default branch:** `main`

## Current collaboration state

- Grok owns backend and business-module implementation.
- ChatGPT owns frontend, accessibility, Android/mobile and desktop experience, screenshots and frontend marketing assets.
- Shared source of truth: GitHub commits, pull requests, tests and these handover documents.
- Required attribution: `grokbackend:` and `chatgptfrontend:`.

## Baseline observed before this handover PR

- Latest observed `main` commit: `9ab54856a5883e1a8437c4fdd63cc47b3719543c` — `grokbackend: enforce businessTypeLocked on company saveCompany`.
- Previous collaboration commit: `3853f3b7f183fd0ff1788c8909a18c3ca2b607e9` — added `docs/COLLAB_GROK_CHATGPT.md` and backend business-type lock guard.
- Repository guardrails: read `AGENTS.md`; run `node scripts/ci-guard.mjs` and `npm run test:unit` before pushing code.
- Frontend visual direction: preserve existing SA Invoice Pro identity and emerald/green orb language; improve quality without a brand reset.

## ChatGPT frontend priorities

1. Establish a code-based mobile/desktop UI and accessibility baseline before changing visual components.
2. Review Android edge-to-edge/insets, system gestures, TalkBack semantics, touch targets and permission flows.
3. Audit typography, contrast, scaling, responsive reflow and keyboard access.
4. Define a safe App Lock implementation boundary; native biometric/device authentication must not be simulated by a web-only overlay.
5. Capture genuine Android and desktop product screenshots using synthetic demo data and commit traceable assets.
6. Integrate backend features only against verified contracts.

## Current status

| Workstream | Status | Evidence / next step |
|---|---|---|
| Ownership split | Existing Grok commit | `docs/COLLAB_GROK_CHATGPT.md` |
| Shared protocol | This PR | Await review/merge |
| Accessibility and Android standard | This PR | Apply during frontend audit and implementation |
| Screenshot/advertising standard | This PR | Create captures after real UI/build inspection |
| Frontend code audit | Pending | Inspect current source and tests after protocol handover |
| App Lock implementation | Not started | Confirm native-shell capability and secure storage before design/implementation |
| Production deployment | Not performed by this documentation PR | No deployment implied |

## Handover rule

Update this file when substantial work is completed. Record the owning agent, commit SHA, PR, tested results, unresolved issues and the next action. Do not mark a feature complete without verification.
