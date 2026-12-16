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

## 8. Deploy / CI honesty

- Do not claim production success without deployment/CI confirmation.
- Do not claim Android behaviour without real device or documented test path.
- Prefer green CI on `main` before marketing pushes.

---

## 9. Document maintenance

- Either agent may update this protocol when the human changes process.
- Prefix the commit with the agent making the process change.
- Keep `docs/COLLAB_GROK_CHATGPT.md` short; **this file + AI_HANDOFF.md** are operational.

---

## 10. Acknowledgement line (optional in commits)

```text
Protocol: docs/AI_DEVELOPMENT_PROTOCOL.md · Handoff: docs/AI_HANDOFF.md
```

End of protocol.
