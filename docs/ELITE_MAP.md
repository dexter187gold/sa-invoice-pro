# SA Invoice Pro — Elite Map

**Update 3 · Motion One verdict · View Transitions · delivery batch**  
**Date:** 14 December 2026  
**App version baseline:** **6.83.x**  
**Rule:** Finish modules fully. No vanity helper packs.

---

## 1. Executive scoreboard (Update 3)

| Bucket | Items | Done | Partial | Open | Completion |
|--------|------:|-----:|--------:|-----:|-----------:|
| **A · Core money desk** | 12 | **11** | 1 | 0 | **~96%** |
| **B · Jobs / field** | 14 | **12** | 2 | 0 | **~93%** |
| **C · Clients & POPIA** | 10 | **9** | 1 | 0 | **~95%** |
| **D · Portal & cloud** | 10 | **7** | 3 | 0 | **~85%** |
| **E · Platform & release** | 8 | 3 | 4 | 1 | **~62%** |
| **F · Vertical depth** | 20 | 5 | 7 | 8 | **~42%** |
| **G · Books / team / ops** | 12 | 5 | 5 | 2 | **~62%** |
| **H · UX motion & shell** | 8 | **7** | 1 | 0 | **~94%** |
| **Elite Map total** | **94** | **59** | **24** | **11** | **~76%** |

*Weighted ≈ (59 + 12) / 94 ≈ **76%** — up from ~68% (U2) and ~44% (U1).*

### Delta this batch (what actually landed)

| Delivery | Module impact |
|----------|----------------|
| Invoice share attaches **linked job PDF** | A Open → **Done** |
| `invoice.created/updated/status_changed/paid` webhooks on save | A + D |
| Portal magic-link **3× retry** + clearer errors | C/D Partial → stronger |
| POPIA **purgeExpiredClients** (soft anonymise) | C retention path |
| **View Transitions** helper + CSS | H |
| Motion One **researched & rejected as default** | H decision locked |
| `PageFade` → `motion-fade-in` | H |
| Unit smoke: `tests/viewTransitions.test.js` | E |

---

## 2. Motion One (checked) — decision

| Question | Answer |
|----------|--------|
| What is it? | Small WAAPI-based animation library (`motion` / `@motionone/*`) |
| Bundle? | ~3–8 KB core; React bindings more |
| Do we add it now? | **No** — CSS utilities cover pilot needs |
| When yes? | Only multi-step JS timelines (coach marks) with budget OK |

Full write-up: `docs/MOTION_ONE_AND_VIEW_TRANSITIONS.md`

---

## 3. View Transitions API (explored) — decision

| Question | Answer |
|----------|--------|
| API | `document.startViewTransition(cb)` |
| Support | Chromium strong; progressive no-op elsewhere |
| Shipped | `src/lib/viewTransitions.js` + CSS root fade |
| Usage | `navigateWithTransition(nav, path)` when wiring nav buttons |

---

## 4. Module rows (high-signal only)

### A · Money — **~96%**
- Invoice refs, LinkedJobsPanel, multi-job bill: **Done**
- Job PDF attached on invoice WhatsApp when linked: **Done**
- Payments Paystack depth: **Partial** (not this batch)

### B · Jobs — **~93%**
- Status machine, print/PDF, approval, account-code refs: **Done**
- Photos desk picker + offline queue badge: **Partial**

### C · POPIA — **~95%**
- CRUD, codes, consent, export: **Done**
- Retention purge helper: **Done** (wire Privacy UI button next)
- Portal PIN always: **Partial** (retry shipped; cloud-dependent)

### D · Portal — **~85%**
- Approve/Reject, portal.access webhook, magic-link retry: **Done/Partial**
- Standalone client-portal PIN smoke: **Partial**

### H · Motion — **~94%**
- Orb single/double tap, CSS motion pack, VT helper, Motion One verdict: **Done**
- Traditional layout toolbar parity: **Partial**

### E · Platform — **~62%** (honest)
- Still gated on **CI green packaging** on tip before “stable release” language

---

## 5. Near-term board (P0–P3)

| Pri | Item | Why |
|-----|------|-----|
| **P0** | CI e2e + APK green on tip | Release honesty |
| **P1** | Privacy UI button → `purgeExpiredClients` | Make purge operable |
| **P1** | Wire `navigateWithTransition` on primary nav links | Feel modern on Chromium |
| **P2** | Offline queue badge on `/field` | Field trust |
| **P2** | Paystack webhook depth | Payments Partial |
| **P3** | IT WhatsApp pack polish | Vertical 100% |

---

## 6. What we will not do

- Add Framer Motion / GSAP / Motion One as default
- Claim 100% Elite while E packaging is red
- Open Horizon 2027 until Elite Map ≥ 95% weighted with CI green

---

## 7. After Elite Map

**Horizon 2027** — store, books depth, multi-vertical marketing. Not before.

---

*Update 3 closes the “other suggestions” loop from Update 2 with code + docs, not slogans.*
