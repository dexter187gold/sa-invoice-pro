# SA Invoice Pro — shared AI development protocol

**Effective:** 16 December 2026  
**Repository:** `dexter187gold/sa-invoice-pro`  
**Default branch:** `main`

This file is the shared operating agreement for Grok (backend) and ChatGPT (frontend). GitHub is the shared source of truth. Each agent must inspect the latest repository state before acting; neither agent should rely on conversation memory as the only handover.

## 1. Ownership

| Owner | Primary responsibility | Commit prefix |
|---|---|---|
| Grok | Backend architecture, business modules, data persistence, APIs/contracts, licence/trial rules, access control, sync, workers, server and database | `grokbackend:` |
| ChatGPT | Frontend design and implementation, CSS, layouts, responsive behaviour, Android/mobile UX, desktop UX, accessibility, gestures, frontend integration, genuine product screenshots and marketing assets | `chatgptfrontend:` |

Both agents share responsibility for integration tests, contract agreement, regression prevention and documenting cross-layer changes. Ownership does not prohibit a necessary cross-layer fix; it requires coordination and clear attribution.

## 2. Mandatory start-of-task sync

Before changing code, each agent must:

1. Read this protocol, `AGENTS.md`, and `docs/COLLAB_GROK_CHATGPT.md`.
2. Inspect the latest commits on `main`, including the other agent's commits since their last session.
3. Inspect open pull requests and relevant changed files.
4. Read the existing implementation and tests before assuming a feature or API exists.
5. Identify overlapping files or dependencies and coordinate through a PR comment or handover note before conflicting edits.
6. Start a named feature branch from the latest `main`; do not work directly on `main`.

After a merge, refresh the local/remote view of `main` before the next task. Never force-push over the other agent's work.

## 3. Commit, branch and pull-request conventions

- ChatGPT branches: `chatgptfrontend/<short-feature-name>`.
- Grok branches: `grokbackend/<short-feature-name>` (or another clearly Grok-attributed name).
- Every ChatGPT commit subject starts with `chatgptfrontend:`.
- Every Grok commit subject starts with `grokbackend:`.
- PR titles start with `[chatgptfrontend]` or `[grokbackend]`.
- PR descriptions state scope, files/areas touched, API impact, tests run, tests not run, risks and handover notes.
- Keep commits focused. Do not combine unrelated frontend and backend work merely to make one commit.
- Never claim a change is deployed because it was committed or merged. Verify the relevant deployment workflow and live target separately.

## 4. Backend/frontend contract workflow

For work requiring both layers:

1. The backend owner documents the request/response shape, field names, validation, permissions, error behaviour, persistence and compatibility before or with the implementation.
2. The frontend owner reads the actual implementation and contract; do not invent endpoints, response fields or security guarantees.
3. Agree on breaking changes before merging. Prefer additive, backwards-compatible changes.
4. Record the authoritative source file and contract version/location in the handover.
5. Test success, empty, loading, validation, permission-denied, offline and server-error states where applicable.
6. The other agent acknowledges the handover in the PR conversation or a follow-up commit.

If the UI can be developed independently using existing behaviour, ChatGPT may proceed without waiting for unrelated backend work. Do not create fake controls or mock success for backend-dependent capabilities.

## 5. Quality and repository safeguards

- Follow `AGENTS.md` for all repository-specific guardrails.
- Before pushing, run `node scripts/ci-guard.mjs` and `npm run test:unit`; run relevant build and E2E checks for the changed area.
- Keep `package.json`, `version.json`, README version heading and CHANGELOG version aligned whenever a version bump is genuinely required.
- Do not add placeholders, empty stubs, fabricated data or unimplemented controls.
- Preserve existing business rules, licence entitlements, customer data and offline behaviour unless the task explicitly changes them.
- Do not weaken security or permission checks to make a UI flow appear to work.
- Record failed, skipped and unavailable tests honestly.
- Do not trigger production deployments, automatic retries or unrelated workflow runs without explicit user instruction.

## 6. Frontend experience standard

Every frontend feature is designed and verified for both Android/mobile and desktop. Tablet, resized windows and hybrid input should be considered where relevant. Mobile is not a shrunken desktop; desktop is not an enlarged phone.

Keep the existing SA Invoice Pro visual identity: brand mark, forest/emerald palette, green orb/navigation character and established visual language. Improve hierarchy, spacing, typography, contrast, clarity and consistency without replacing the identity with an unrelated theme.

Use the detailed standard in `docs/FRONTEND_ACCESSIBILITY_ANDROID.md`.

## 7. Screenshots and marketing assets

ChatGPT owns the frontend screenshot and marketing-capture workflow. Save genuine, versioned product captures and supporting metadata in the repository as described in `docs/FRONTEND_MARKETING_CAPTURE.md`.

Screenshots must represent the actual app build, use clean demo data, exclude real customer/personal information and be traceable to a commit. Do not advertise a feature based only on a mockup or an unverified implementation. Desktop captures should be produced from a desktop browser/automated viewport or CI; the user must not be required to supply a desktop screenshot from their phone.

## 8. Shared handover records

For each substantial PR, update the relevant records:

- `docs/COLLAB_GROK_CHATGPT.md`: ownership and quick collaboration map.
- `docs/AI_DEVELOPMENT_PROTOCOL.md`: this operating agreement.
- `docs/AI_HANDOVER.md`: current work, owner, commit/PR, dependencies and next action.
- `docs/API_CONTRACTS.md`: verified cross-layer contracts only; link to implementation and tests.
- `docs/INTEGRATION_STATUS.md`: working, pending, blocked and broken integrations.
- `docs/TEST_STATUS.md`: last verified test results, commit SHA, run links and skipped checks.
- Existing product roadmap files remain the product-priority source; do not create competing roadmaps.

Do not mark an item complete without evidence. Include commit SHAs and PR links, not just descriptions.

## 9. Handover message format

Every cross-agent handover should contain:

- **Owner / attribution**
- **Commit SHA and PR**
- **What changed**
- **Files and authoritative implementation locations**
- **Contract/API impact**
- **Tests run and results**
- **Known limitations or risks**
- **What the receiving agent must do next**
- **Whether a deployment was performed and verified**

A PR comment is the preferred acknowledgement channel. A commit is the durable record; a conversation message alone is not a repository handover.

## 10. Current collaboration rule

Grok must read and follow this file for backend work. ChatGPT must do the same for frontend work. Both must inspect the other's newest commits before touching shared surfaces. If ownership or a contract is unclear, stop the conflicting change and ask for agreement rather than guessing.
