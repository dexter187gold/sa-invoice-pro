# SA Invoice Pro — Elite Map

**Update 2 · Motion + jobs + webhooks batch**  
**Date:** 14 December 2026  
**App version baseline:** **6.83.0**  
**Tip policy:** Complete each **module fully** before starting the next. No parallel “mega packs” until this map is closed.

---

## 1. Reset of objectives

| Old track | Status |
|-----------|--------|
| Critical beta / pilot path | **Closed** (pilot usable) |
| SME business modules registry | **Closed** (packs registered) |
| World Domination priority pack (outcome list) | **Closed** for pilot scope |
| Helper-count / vanity batches | **Retired** as a goal |

| New track | Rule |
|-----------|------|
| **Elite Map** | Single active roadmap |
| **Module-complete** | Finish Front + Back + tests/smoke for a module before the next |
| **Stable bar** | CI green (unit/e2e) before calling a module “Done”; APK/Windows green before calling a **platform** module Done |
| **After Elite Map** | Only then open a new roadmap (2027 growth / store / books depth) |

**Definition of Done (module):**
1. UI works on desktop **and** mobile viewport  
2. Data path is real (IndexedDB / cloud as designed) — no placeholders  
3. Happy path smoke documented (or e2e where feasible)  
4. No known blocker bugs on that path  
5. Elite Map row updated to **Done**

---

## 2. Progress stats (Update 2)

### Overall Elite Map

| Bucket | Items | Done | Partial | Open | Completion |
|--------|------:|-----:|--------:|-----:|-----------:|
| **A · Core money desk** | 12 | 9 | 2 | 1 | **~83%** |
| **B · Jobs / field** | 14 | 11 | 3 | 0 | **~89%** |
| **C · Clients & POPIA** | 10 | 8 | 2 | 0 | **~90%** |
| **D · Portal & cloud** | 10 | 6 | 3 | 1 | **~75%** |
| **E · Platform & release** | 8 | 3 | 3 | 2 | **~56%** |
| **F · Vertical depth (non-IT)** | 20 | 5 | 6 | 9 | **~40%** |
| **G · Books / team / ops** | 12 | 4 | 5 | 3 | **~54%** |
| **H · UX motion & shell** *(new)* | 6 | 4 | 2 | 0 | **~83%** |
| **Elite Map total** | **92** | **50** | **26** | **16** | **~68%** |

*Scoring: Done = 1, Partial = 0.5, Open = 0 → weighted ≈ (50 + 13) / 92 ≈ **68%**.*

### Delta since Update 1 (10 Dec)

| Change | Impact |
|--------|--------|
| Job status machine + allowed transitions UI | B quality |
| Job print / PDF + client approval desk+portal | B Partial → Done |
| Account-code job/invoice refs + LinkedJobsPanel | A/B Partial → Done |
| Orb: single-tap rails / double-tap menu / start collapsed | H new Done |
| CSS motion utilities + animation stack doc | H Done |
| Status webhooks (`ticket.status_changed`, `portal.access`) | D Partial → stronger |
| ActionToolbar / ActionMenu SPA Links | H/A Partial → Done |

### Stable baseline vs Elite

| Layer | Assessment |
|-------|------------|
| Live web IT pilot desk | **Stable enough for pilot** |
| Tip CI (e2e / APK / Windows / Worker) | **Watch latest tip** — packaging must stay green |
| Packaging | Prefer last fully green asset tag if tip packaging fails |
| Objective | **Module-complete Elite Map before Horizon 2027** |

---

## 3. Execution order (strict sequence)

1. **E0 — Release hygiene** (CI green on tip)  
2. **A — Core money** (attach job PDF on invoice send still Open)  
3. **B — Jobs / field** (mobile polish + offline queue badge)  
4. **C — Clients & POPIA** (retention purge)  
5. **D — Portal & cloud** (PIN reliability)  
6. **H — UX motion** (apply utilities on list pages)  
7. **G — Books / team** (pilot-needed only)  
8. **F — Vertical depth** (IT first to 100%)  
9. **E — Store / signing** (external)  

---

## 4. Module detail (Front / Back)

Legend: **Done** · **Partial** · **Open**

### A · Core money desk

| Module | Front | Back | Notes | Next to finish |
|--------|-------|------|-------|----------------|
| Invoices list + edit | Done | Done | VAT, logo PDF | — |
| Quotes | Done | Done | ActionToolbar + row menu | Accept → invoice always |
| Payments local | Done | Partial | Paystack return Partial | Webhook depth |
| Invoice **references** (`C0001-I0003`) | Done | Done | Header + chips + WA caption | PDF template brand line |
| Attach **job card PDF** when sending invoice | Open | Open | Linked job exists | Share both files |
| Multi-job bill | Done | Done | `/tickets/bill` | Regression smoke |
| Linked jobs on invoice edit | Done | Done | `LinkedJobsPanel` | — |
| Money helpers (`deskMoney`) | Partial | n/a | Unwired helpers | Wire or delete |

**Group ~83%.** Remaining Open: attach job PDF with invoice share.

---

### B · Jobs / field

| Module | Front | Back | Notes | Next to finish |
|--------|-------|------|-------|----------------|
| Job desk kanban + detail | Done | Done | Create form + archive views | Mobile polish |
| Snipe → invoice | Done | Done | Archives history | — |
| Job print / PDF | Done | Done | Account-code ref on slip/PDF | — |
| Photos / docs on job | Partial | Partial | Tech mode camera | Full desk picker parity |
| Technician mode `/field` | Done | Done | GPS + notes + photo | Offline queue indicator |
| Client **approval** via portal | Done | Done | Approve→open · Reject→draft | Cloud POST parity harden |
| Auto-match jobs ↔ invoice | Done | Done | LinkedJobsPanel | Multi-select attach |
| Short job refs (`C0001-J0003`) | Done | Done | Cards, detail, PDF | — |
| Status transition machine | Done | Done | Allowed next only + webhooks | — |
| Field CSS / responsive | Partial | n/a | | Ticket split on phone |

**Group ~89%.**

---

### C · Clients & POPIA

| Module | Front | Back | Notes | Next to finish |
|--------|-------|------|-------|----------------|
| Client CRUD + **edit** | Done | Done | | — |
| Account codes | Done | Done | Used on jobs/invoices | — |
| Merge / soft-delete | Done | Done | | — |
| POPIA centre `/privacy` | Done | Done | | Retention **purge job** |
| Consent log | Done | Done | | Optional IndexedDB |
| Client portal magic link / PIN | Partial | Partial | Cloud dependent | Reliability + copy |
| Statement PDF / WA | Done | Done | | — |

**Group ~90%.**

---

### D · Portal & cloud

| Module | Front | Back | Notes | Next to finish |
|--------|-------|------|-------|----------------|
| In-app Portal page | Done | Partial | Approve/Reject jobs | Media download parity |
| `portal.access` webhook | Done | Done | On successful load | — |
| Status webhooks (job) | Done | Done | `ticket.status_changed` / `done` | Invoice status parity |
| Magic link / PIN issue | Partial | Partial | PortalCard | Offline UX |
| Standalone client-portal deploy | Partial | Partial | pages project | PIN login smoke |
| Cloud sync push invoice status | Partial | Partial | | Harden errors |

**Group ~75%.**

---

### E · Platform & release

| Module | Front | Back | Notes | Next to finish |
|--------|-------|------|-------|----------------|
| Unit tests | Done | n/a | | Keep green |
| e2e-smoke | Partial | n/a | Watch tip | Fix when red |
| Signed APK | Partial | n/a | | Green on tip |
| Windows MSI / Tauri | Partial | n/a | | Green on tip |
| Worker deploy | Done | Done | Often green | — |
| Store listing | Open | Open | External | After CI green |

**Group ~56%.** Gate: CI packaging green before “stable release” language.

---

### F · Vertical depth

| Module | Front | Back | Notes | Next to finish |
|--------|-------|------|-------|----------------|
| IT vertical (invoice/quote/job) | Done | Done | Pilot path | WhatsApp pack polish |
| Other verticals (retail, trades, …) | Partial | Open | Registry exists | One vertical fully |

**Group ~40%.** Do not expand until A–D Open blockers clear.

---

### G · Books / team / ops

| Module | Front | Back | Notes | Next to finish |
|--------|-------|------|-------|----------------|
| Expenses | Partial | Partial | | Pilot polish |
| Reports | Partial | Partial | | |
| Team / seats | Partial | Partial | License device limits | |
| Webhooks settings UI | Done | Done | New event types | Invoice status fire |

**Group ~54%.**

---

### H · UX motion & shell *(Update 2)*

| Module | Front | Back | Notes | Next to finish |
|--------|-------|------|-------|----------------|
| Green orb single-tap rails | Done | n/a | Start collapsed; expand/hide | — |
| Green orb double-tap menu | Done | n/a | + swipe up | — |
| ActionToolbar / ActionMenu | Done | n/a | SPA Link | Apply on more pages |
| CSS motion utilities | Done | n/a | `styles.motion.css` | Use on list pages |
| Animation stack doc | Done | n/a | `docs/ANIMATION_STACK.md` | — |
| Traditional layout parity | Partial | n/a | | Toolbar on side nav |

**Group ~83%.**

---

## 5. Batch log (Update 2)

| Batch | Items (examples) | Result |
|-------|------------------|--------|
| **Jobs machine** | Transitions, archive, approval, print, refs | B lifted to ~89% |
| **Invoice link** | LinkedJobsPanel, account refs | A refs Done |
| **Orb + motion** | Single/double tap, CSS motion pack | H opened & mostly Done |
| **Webhooks** | Job status + portal.access events | D improved |
| **Docs** | ANIMATION_STACK + this Elite Map update | Planning current |

---

## 6. Near-term board (P0–P3)

| Priority | Item | Why |
|----------|------|-----|
| **P0** | CI green on tip (e2e + APK) | Release honesty |
| **P1** | Attach job PDF when sharing invoice | Closes last A Open |
| **P1** | Portal PIN reliability | Fewer support tickets |
| **P2** | Apply `motion-*` classes on list pages | Polish without deps |
| **P2** | `invoice.status_changed` fire on save | Webhook parity |
| **P3** | POPIA retention purge job | Compliance depth |
| **P3** | Offline queue badge on `/field` | Field trust |

---

## 7. What we will **not** do until Elite Map closes

- New 50–200 item “batch packs” of unused helpers  
- Framer Motion / GSAP as default motion stack  
- New business verticals before IT is fully Done  
- Store listing push while CI packaging is red  
- Full Xero/Sage parity as a goal  

---

## 8. After Elite Map = 100%

Open a **new** roadmap (**Horizon 2027**) for:
- App store presence  
- Deeper books  
- Multi-vertical marketing packs  
- Advanced automation  

Until then: **finish modules, keep CI green, CSS-first motion.**
