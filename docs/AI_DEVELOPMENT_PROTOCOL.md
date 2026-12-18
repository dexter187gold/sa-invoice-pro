# AI Development Protocol — SA Invoice Pro

**Status:** Permanent coordination contract  
**Repo:** https://github.com/dexter187gold/sa-invoice-pro  
**Branch of record:** `main`  
**Effective:** 16 December 2026  

This file is the source of truth for how **Grok** and **ChatGPT** work on this repository.  
Do **not** rely on chat history alone. Read this document, **`docs/AI_HANDOFF.md`**, and recent commits before changing code.

---

## 1. Hard limitation (read this first)

Git commits **do not** automatically message another AI session.

They only create a **shared record**. Each agent must **inspect** that record at the start of work:

1. Latest commits on `main`
2. Commit subjects prefixed `grokbackend:` or `chatgptfrontend:`
3. This protocol and **`docs/AI_HANDOFF.md`**

**There is no automatic cross-call between ChatGPT and Grok.**  
A request to one product does not start the other. The human (or a single host that runs both) must trigger both sides.

If you did not inspect commits and the handoff board, you are not coordinated.

---

## 2. Role split

| Agent | Owns | Does not own |
|-------|------|----------------|
| **Grok** | Backend: IndexedDB/OPFS, license/trial, access control, vertical **data** packs & lock persistence, sync, webhooks, license server, POPIA data ops, workers | Drive-by CSS, visual redesign, Android UX chrome, marketing screenshots |
| **ChatGPT** | Frontend: CSS/layout, visual identity polish, accessibility, Android permissions/gestures/lock UX, mobile+desktop presentation, advertising snapshots in-repo | Silent changes to DB schema, license math, access rules, server APIs |

Shared product truth (brand mark, emerald desk feel, offline-first invoicing) must be **preserved** by both.

---

## 3. Commit title convention (mandatory)

Every commit subject **starts** with one of:

```text
grokbackend: <imperative summary>
chatgptfrontend: <imperative summary>
```

Examples:

```text
grokbackend: enforce businessTypeLocked on saveCompany
chatgptfrontend: improve mobile setup contrast and focus rings
```

Rules:

- One primary owner per commit (no mixed “everything” commits).
- If a feature needs both layers: **backend contract first** (`grokbackend:`), then UI (`chatgptfrontend:`), unless the change is purely presentational.
- Do not rewrite the other agent’s last commit without a documented reason in the commit body.

---

## 4. Startup checklist (every session)

Before editing:

1. Read **`docs/AI_HANDOFF.md`** (what the other agent left for you).
2. Inspect last 15–20 commits on `main` (both prefixes).
3. Skim this protocol for scope boundaries.
4. Prefer surgical edits; no placeholder wipes of large files.
5. Preserve customer data safety invariants (staged restore, no credential clobber).
6. End of session: update **your** section in `docs/AI_HANDOFF.md`.

---

## 5. Backend contracts (Grok maintains; ChatGPT consumes)

| Contract | Location |
|----------|----------|
| Trial days | `src/lib/license.js` → `ALPHA_TRIAL_DAYS` (7) |
| Path access | `src/lib/accessControl.js` |
| Vertical packs (data) | `src/verticals/packs.js` |
| Apply + local lock | `src/verticals/applyVertical.js` |
| Company lock merge rules | `src/lib/businessTypeLockBackend.js` |
| Company put enforcement | `src/lib/dbCore.js` → `saveCompany` |
| Setup lock helper | `src/lib/companyVerticalLock.js` |
| Handoff board | `docs/AI_HANDOFF.md` |
| Collab short guide | `docs/COLLAB_GROK_CHATGPT.md` |

Events ChatGPT may listen for:

- `sa-business-type`
- `sa-vertical-applied`
- `sa-license-updated`

Field names to keep stable:

- `company.businessType`
- `company.businessTypeLocked`
- `trialStartedAt` (settings)

---

## 6. Frontend contracts (ChatGPT maintains; Grok avoids)

- Global and vertical **presentation** CSS (`styles*.css`, layout, type scale).
- Component structure and interaction polish.
- Accessibility (focus, contrast, labels) for mobile and desktop.
- Android-oriented UX (permissions prompts copy placement, gestures, app lock **UI**).
- Marketing screenshots under an agreed folder when captured.

Grok must not “fix layout” by replacing page components in backend commits.

---

## 7. Conflict resolution

1. **Data safety** wins over aesthetics.  
2. **Locked business type** wins over settings UI that tries to change it.  
3. If both edited the same file: prefer merge that keeps both intents; if impossible, owner of the layer decides for that file type.  
4. Owner (human) overrides either agent.

---

## 8. Deployment quality gate (mandatory)

No production deployment, release publication, or platform package build may run directly from a push to `main`.

The required sequence is:

1. Every pull request targeting `main` runs **CI Quality Gate** against the exact PR head SHA.
2. The gate must pass: dependency install, CI guard (exports/version/placeholders), unit/regression tests, production build, Playwright E2E, licence-security tests, client-portal syntax check, and Cloudflare Worker dry-run.
3. After a commit reaches `main`, the same gate runs against that exact main SHA.
4. Cloudflare Worker, client portal, Android APK, Windows installers, and versioned GitHub releases may start only from a successful **CI Quality Gate** `workflow_run` on `main`.
5. Every downstream workflow must check out `github.event.workflow_run.head_sha`, not the current moving `main` branch.
6. Revalidate the checked-out SHA immediately before deploy/package. A failed, cancelled, skipped, or missing gate means **no deployment**.
7. Never use `continue-on-error` for build validation or dry-run steps that protect production.
8. Do not rerun a failed workflow as a substitute for fixing its root cause. Fix the source/test/configuration first, commit the fix, then run the gate on that new SHA.
9. Historical failed runs remain historical records. A corrected later SHA can pass; it does not rewrite the result of an older immutable commit.
10. A commit is not "green" until the current SHA's required checks have completed successfully. Pending and cancelled are not pass.

**Repository limitation to address:** the repository currently has no npm lockfile. Until a reviewed `package-lock.json` is committed, CI must use the explicit `npm install --no-audit --no-fund` fallback; do not enable setup-node npm caching or `npm ci` unconditionally.

Branch protection / rulesets should require the `quality-gate` check before merge. The current GitHub connection exposes branch-protection reads but not ruleset/branch-protection writes; therefore the workflows themselves enforce the pre-deployment gate, but the merge-blocking repository setting still needs an owner/admin change in GitHub Settings.

---

## 9. Deploy / CI honesty

- Do not claim production success without deployment/CI confirmation.
- Do not claim Android behaviour without real device or documented test path.
- Prefer green CI on `main` before marketing pushes.

---

## 10. Document maintenance

- Either agent may update this protocol when the human changes process.
- Prefix the commit with the agent making the process change.
- Keep `docs/COLLAB_GROK_CHATGPT.md` short; **this file + AI_HANDOFF.md** are operational.

---

## 11. Acknowledgement line (optional in commits)

```text
Protocol: docs/AI_DEVELOPMENT_PROTOCOL.md · Handoff: docs/AI_HANDOFF.md
```

End of protocol.
