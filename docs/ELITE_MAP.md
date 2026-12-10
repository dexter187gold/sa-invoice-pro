# SA Invoice Pro — Elite Map

**Update 1 · Post-stable baseline**  
**Date:** 10 December 2026  
**App version baseline:** **6.82.0**  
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

## 2. Progress stats (Update 1)

### Overall Elite Map

| Bucket | Items | Done | Partial | Open | Completion |
|--------|------:|-----:|--------:|-----:|-----------:|
| **A · Core money desk** | 12 | 7 | 4 | 1 | **~67%** |
| **B · Jobs / field** | 14 | 6 | 6 | 2 | **~57%** |
| **C · Clients & POPIA** | 10 | 7 | 2 | 1 | **~75%** |
| **D · Portal & cloud** | 10 | 3 | 5 | 2 | **~40%** |
| **E · Platform & release** | 8 | 2 | 3 | 3 | **~31%** |
| **F · Vertical depth (non-IT)** | 20 | 4 | 6 | 10 | **~30%** |
| **G · Books / team / ops** | 12 | 3 | 5 | 4 | **~38%** |
| **Elite Map total** | **86** | **32** | **31** | **23** | **~44%** |

*Scoring: Done = 1, Partial = 0.5, Open = 0 → overall ≈ (32 + 15.5) / 86 ≈ **55% weighted**; conservative “fully done only” = **37%** (32/86). Report **~44%** as midpoint of those views for planning.*

### Stable baseline vs Elite

| Layer | Assessment |
|-------|------------|
| Live web IT pilot desk | **Stable enough for pilot** |
| Tip CI (e2e / APK / Windows / Worker) | **Not release-green** on recent tip |
| Packaging | Prefer last green asset tag (e.g. 6.74.x packages) until CI green |
| Objective | **Module-complete Elite Map before new product roads** |

---

## 3. Execution order (strict sequence)

Work **one module group at a time** in this order:

1. **E0 — Release hygiene** (CI green on tip) — *gate for “stable” claims*  
2. **A — Core money** (invoices, quotes, payments refs)  
3. **B — Jobs / field** (print, attach, approval UI, technician polish)  
4. **C — Clients & POPIA** (finish Partial rows)  
5. **D — Portal & cloud**  
6. **G — Books / team** (only what pilots need)  
7. **F — Vertical depth** (IT first to 100%, then next vertical fully)  
8. **E — Store / signing** (external)  

Do **not** start F-deep vertical features while A–D still have Open blockers on the pilot path.

---

## 4. Module detail (Front / Back)

Legend: **Done** · **Partial** · **Open**

### A · Core money desk

| Module | Front | Back | Notes | Next to finish |
|--------|-------|------|-------|----------------|
| Invoices list + edit | Done | Done | VAT, logo PDF | Account-code refs on PDF |
| Quotes | Done | Done | Accept → invoice path Partial | Wire accept → invoice always |
| Payments local | Done | Partial | Paystack return Partial | Webhook depth later (D/E) |
| Invoice **references** (`C0001-I0003`) | Partial | Partial | Helpers exist | Apply on create + PDF |
| Attach **job card PDF** when sending invoice | Open | Open | — | Generate + share with invoice |
| Multi-job bill | Done | Done | `/tickets/bill` | Regression smoke |
| Money helpers (`deskMoney`) | Partial | n/a | Unwired helpers | Wire or delete |

**Group target:** 100% Done before leaving A.

---

### B · Jobs / field

| Module | Front | Back | Notes | Next to finish |
|--------|-------|------|-------|----------------|
| Job desk kanban + detail | Done | Done | Soft-delete Done | Mobile polish pass |
| Snipe → invoice | Done | Done | — | — |
| Job print / PDF like invoice | Partial | Partial | WA share path | Dedicated print layout |
| Photos / docs on job | Partial | Partial | Tech mode camera Done | Full desk picker parity |
| Technician mode `/field` | Done | Done | GPS + notes + photo | Offline queue indicator |
| Client **approval** via portal | Partial | Partial | Helpers exist | Portal Approve/Reject UI |
| Auto-match jobs ↔ invoice | Partial | Open UI | Helper exists | Invoice send UI |
| Short job refs (`C0001-J0003`) | Partial | Partial | — | Show on cards + PDF |
| Field CSS / responsive | Partial | n/a | `responsive-2027` | Ticket split on phone |

**Group target:** approval + print + attach-on-invoice Done.

---

### C · Clients & POPIA

| Module | Front | Back | Notes | Next to finish |
|--------|-------|------|-------|----------------|
| Client CRUD + **edit** | Done | Done | Fixed Dec 2026 | — |
| Account codes | Done | Done | — | Use everywhere as ref |
| Merge / soft-delete | Done | Done | — | — |
| POPIA centre `/privacy` | Done | Done | Export, anonymise, retention | Retention **purge job** Open |
| Consent log | Done | Done | localStorage | Optional IndexedDB later |
| Client portal magic link / PIN | Partial | Partial | Cloud dependent | Reliability + copy |
| Statement PDF / WA | Done | Done | — | — |

**Group target:** portal login reliability + optional retention purge.

---

### D · Portal & cloud

| Module | Front | Back | Notes | Next to finish |
|--------|-------|------|-------|----------------|
| Client portal shell | Partial | Partial | Job list + attachments Partial | Job PDF download |
| Portal job **approve/reject** | Open | Partial | Local helper | End-to-end |
| Portal quote accept | Partial | Partial | — | Stabilize |
| Cloud sync / queue | Partial | Partial | — | Conflict UI |
| License devices / isolation | Partial | Partial | — | Harden |
| Magic link + PIN | Partial | Partial | — | E2E |

**Group target:** job approval loop fully usable for pilots.

---

### E · Platform & release

| Module | Front | Back | Notes | Next to finish |
|--------|-------|------|-------|----------------|
| Themes light/dark | Done | n/a | Legacy archived | — |
| PWA offline shell | Done | Partial | — | Cache strategy review |
| CI e2e + unit | Partial | Partial | Often red on tip | **Gate: green on main** |
| Android APK | Partial | Partial | Assets lag tip | Green workflow |
| Windows MSI/setup | Partial | Partial | — | Green workflow |
| Pages / Worker deploy | Partial | Partial | — | Green deploy |
| Play Store / Authenticode | Open | External | Owner | After CI green |
| Live payment webhooks | Open | Open | — | After A/D money paths |

**E0 first:** restore CI green; do not claim new “stable release” until then.

---

### F · Vertical depth (business types)

**Rule:** Complete **IT** module set to Done, then pick **one** next vertical and finish it fully.

#### F1 · IT / MSP (`it_msp`) — priority vertical

| Sub-module | Front | Back | Status |
|------------|-------|------|--------|
| Invoices / quotes / clients | Done | Done | Pilot |
| Job cards + field | Partial→Done track | Done core | Finish B |
| Document studio 64+ | Done | Done | Keep |
| Products / services presets | Done | Done | — |
| WhatsApp inbound packs | Partial | Partial | Stabilize replies |
| Catalog install pack | Done | Done | — |
| IT-specific CSS / nav | Partial | n/a | Comfort pass |

**IT vertical target:** 100% Done on table above before F2.

#### F2+ · Other verticals (retail, trades, auto, …)

| Sub-module | Front | Back | Status |
|------------|-------|------|--------|
| Catalog pack install | Done | Done | All registered |
| Document stubs | Partial | Partial | Thin vs IT |
| Vertical workflows (POS, GPS routes, etc.) | Open | Open | **One vertical at a time after IT** |

---

### G · Books / team / ops

| Module | Front | Back | Status |
|--------|-------|------|--------|
| Expenses / petty | Partial | Partial | Pilot-optional |
| Accounting views | Partial | Partial | Not full books |
| Employees / payroll | Partial | Partial | Defer full Done unless pilot needs |
| Bank import | Partial | Partial | Improve match later |
| Team / seats | Partial | Partial | License-linked |
| Reports | Partial | Partial | Wire deskReports or cut |

**Rule:** Only force Done here if a pilot blocks; otherwise after A–D and IT.

---

## 5. Update 1 changelog (baseline features counted)

Already on the board as Done or strong Partial (post-stable):

- Client **edit** + account codes  
- Light / Dark themes only  
- POPIA centre + export / anonymise  
- Technician mode `/field`  
- Job approval **helpers** (UI still Partial)  
- Streaming backup / OPFS recovery (pilot path)  
- Multi-job invoice  
- IT catalogs + document templates  

---

## 6. Near-term sprint board (next modules only)

| Priority | Module | Outcome |
|----------|--------|--------|
| **P0** | E0 CI hygiene | e2e + build green on `main` |
| **P1** | B Job print PDF | Print/share parity with invoice |
| **P1** | B/D Portal job approval UI | Approve → open, reject → draft |
| **P1** | A Invoice + job attach on send | One share action |
| **P2** | A/B Account-code refs everywhere | PDF + lists |
| **P2** | C Portal PIN reliability | Fewer support tickets |
| **P3** | F1 IT WhatsApp + CSS | IT vertical 100% |

---

## 7. What we will **not** do until Elite Map closes

- New 50–200 item “batch packs” of unused helpers  
- New business verticals before IT is fully Done  
- Store listing push while CI packaging is red  
- Full Xero/Sage parity as a goal  
- Claiming 100% on old 8 000-item aspirational counts  

---

## 8. After Elite Map = 100%

Open a **new** roadmap (suggested name: **Horizon 2027**) for:

- Store listings & signing  
- Live payment ops  
- Multi-vertical depth  
- Accountant API / multi-staff matrix  

Until then, **Elite Map is the only active plan.**

---

## 9. Stats snapshot (printable)

```
ELITE MAP UPDATE 1 — 2026-12-10 — baseline v6.82.0
Modules tracked:     86
Done:                32  (~37%)
Partial:             31
Open:                23
Planning completion: ~44% (Done + half Partial)
Next gate:           E0 CI green → then A/B module-complete sequence
Active vertical:     IT / MSP until 100%
Policy:              One module fully Done before the next
```

*Update this file only when a module moves status; bump “Update N” and date.*
