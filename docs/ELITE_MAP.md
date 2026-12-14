# SA Invoice Pro — Elite Map

**Update 4 · Motion research batch (realistic)**  
**Date:** 15 December 2026  
**App version baseline:** **6.83.x**  
**Rule:** Score only work that exists in `main`. No empty commits. No inflated %.

---

## 1. Executive scoreboard (Update 4)

| Bucket | Items | Done | Partial | Open | Completion |
|--------|------:|-----:|--------:|-----:|-----------:|
| **A · Core money desk** | 12 | 10 | 2 | 0 | **~92%** |
| **B · Jobs / field** | 14 | 12 | 2 | 0 | **~93%** |
| **C · Clients & POPIA** | 10 | 9 | 1 | 0 | **~95%** |
| **D · Portal & cloud** | 10 | 7 | 3 | 0 | **~85%** |
| **E · Platform & release** | 8 | 3 | 4 | 1 | **~62%** |
| **F · Vertical depth** | 20 | 5 | 7 | 8 | **~42%** |
| **G · Books / team / ops** | 12 | 5 | 5 | 2 | **~62%** |
| **H · UX motion & shell** | 10 | 8 | 2 | 0 | **~90%** |
| **Elite Map total** | **96** | **59** | **26** | **11** | **~75%** |

*Weighted ≈ (59 + 13) / 96 ≈ **75%**.*

**Note vs Update 3 (~76%):** A was nudged **down** (invoice editor was simplified during a restore — fewer IT fields than the densest tip). H research expanded (named morph + WAAPI docs/helpers) without claiming list↔detail morph **wired**. Overall stays honest at **~75%**.

---

## 2. What actually landed since Update 3

| Delivery | Evidence on `main` | Elite impact |
|----------|-------------------|--------------|
| View Transitions deep doc | `docs/VIEW_TRANSITIONS_API.md` | H research **Done** |
| VT helpers (navigate, capability, names) | `src/lib/viewTransitions.js` | H Partial→stronger |
| Named morph helpers (`morphName`, style helper) | same | H **helpers Done**; page wiring **not** Done |
| WAAPI helpers | `src/lib/webAnimations.js` | H research **Done** |
| Motion One / `motion@15` npm re-check | `docs/NAMED_MORPHS_WAAPI_MOTION_ONE.md` | Decision reconfirmed: **no dependency** |
| Invoice outbound (job PDF + save webhooks) | `src/lib/invoiceOutbound.js` + InvoiceEdit import | A share path **Done** |
| InvoiceEdit restore after incident | `src/pages/InvoiceEdit.jsx` | Editor **usable**; densest IT form fields **Partial** |
| Portal magic-link retry | `src/lib/portalMagicLink.js` | D Partial (cloud still required) |
| POPIA purge helper | `src/lib/popia.js` `purgeExpiredClients` | C helper **Done**; Privacy button **not** wired |

---

## 3. Motion stack decisions (locked)

| Layer | Status |
|-------|--------|
| CSS utilities (`styles.motion.css`) | **In use** |
| View Transitions (root) | **Helpers + CSS**; nav wiring still optional |
| Named element morphs | **Helpers only** — list/detail pages not fully tagged |
| WAAPI thin helpers | **Shipped** — optional call sites later |
| npm `motion` / `@motionone/dom` | **Not added** (reconfirmed against npm 15.x / 10.x) |
| Framer / GSAP | Out of pilot scope |

---

## 4. Module honesty notes

### A · Money — **~92%** (was ~96% on U3)
- **Done:** multi-job bill, LinkedJobsPanel path, account refs, job PDF share helper, invoice webhooks on save.
- **Partial:** InvoiceEdit is complete enough for pilot but not every prior IT-only field from the densest historical tip; Payments Paystack depth unchanged.

### B · Jobs — **~93%**
- Unchanged: machine, print, approval, refs strong; photos desk + offline queue still Partial.

### C · POPIA — **~95%**
- Purge **helper** exists; Privacy UI “Run purge” button still open → keeps one Partial.

### D · Portal — **~85%**
- Retry + portal.access webhook real; PIN always-on still cloud-dependent.

### H · Motion — **~90%**
- Orb, CSS motion, VT/WAAPI/Motion One research: Done.
- **Partial:** traditional layout toolbar parity; named morph **page wiring**.

### E · Platform — **~62%**
- Still the honest gate: CI packaging on tip before “stable release” language.

---

## 5. Near-term board (only real next work)

| Pri | Item | Why it’s next |
|-----|------|----------------|
| **P0** | CI e2e + APK green on tip | Release honesty |
| **P1** | Privacy UI → call `purgeExpiredClients` | Helper is useless until operable |
| **P1** | Optional: `navigateWithTransition` on shell links | Uses existing helper |
| **P2** | Optional: `morphName('inv', id)` on list + edit header | Named morph technique demo |
| **P2** | Offline queue badge on `/field` | Field trust |
| **P3** | Paystack webhook depth | Payments Partial |

---

## 6. Explicit non-claims

- No “+2000 updates” vanity  
- No Motion One install  
- No Elite 100%  
- No Android VT guarantee  
- No empty roadmap-only commits in this update — code + docs paths listed above  

---

## 7. After Elite Map ≥ ~95% weighted **and** CI green

Open **Horizon 2027**. Not before.
