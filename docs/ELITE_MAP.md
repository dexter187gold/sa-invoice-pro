# SA Invoice Pro — Elite Map

**Update 5 · Backend vertical + catalog + trial (Grok)**  
**Date:** 16 December 2026  
**App version baseline:** **6.83.x**  
**Rule:** Score only work that exists on `main`. Backend commits use `grokbackend:` · frontend `chatgptfrontend:`.

---

## 1. Executive scoreboard (Update 5)

| Bucket | Items | Done | Partial | Open | Completion |
|--------|------:|-----:|--------:|-----:|-----------:|
| **A · Core money desk** | 12 | 10 | 2 | 0 | **~92%** |
| **B · Jobs / field** | 14 | 12 | 2 | 0 | **~93%** |
| **C · Clients & POPIA** | 10 | 9 | 1 | 0 | **~95%** |
| **D · Portal & cloud** | 10 | 7 | 3 | 0 | **~85%** |
| **E · Platform & release** | 8 | 4 | 3 | 1 | **~69%** |
| **F · Vertical depth** | 20 | **12** | 6 | 2 | **~75%** |
| **G · Books / team / ops** | 12 | 5 | 5 | 2 | **~62%** |
| **H · UX motion & shell** | 10 | 8 | 2 | 0 | **~90%** |
| **Elite Map total** | **96** | **67** | **24** | **5** | **~82%** |

*Weighted ≈ (67 + 12) / 96 ≈ **82%** — up from ~75% (U4), mainly from **F vertical backend** and platform data rules.*

---

## 2. Backend delta since Update 4 (this agent)

| Delivery | Evidence | Elite impact |
|----------|----------|--------------|
| 7-day commercial trial | `ALPHA_TRIAL_DAYS = 7`, full trial path access | E / license |
| Full trial path surface | `accessControl.js` `FULL_TRIAL_PATHS` / `isTrialActive` | E |
| Independent vertical packs (20 types) | `src/verticals/packs.js` | **F** |
| Apply + lock vertical | `applyVertical.js`, setup lock | **F** |
| `businessTypeLocked` on company put | `businessTypeLockBackend.js` + `dbCore.saveCompany` | **F / E** |
| Catalog install via `TYPE_PACK_MAP` | `moduleSetup.installModulePack` | **F** |
| `catalogPackInstalledAt` stamp | company fields after install | **F** |
| Duplicate install blocked unless `force: true` | `code: 'already_installed'` | **F** |
| Dual-agent protocol + handoff | `AI_DEVELOPMENT_PROTOCOL.md`, `AI_HANDOFF.md` | Process |

**Not claimed:** every vertical has unique page code trees (shared desk + pack data is intentional). Frontend page-title wiring is **ChatGPT** scope.

---

## 3. Module honesty notes

### F · Vertical depth — **~75%** (was ~42%)
- **Done (backend):** packs for all 20 types; nav label data; setup merge; catalog map install; lock on company; install stamp + anti-dupe.  
- **Partial:** some verticals rely on shared tickets/products UI (frontend labels); catalog content richness varies by `*Catalog.js`.  
- **Open:** deeper per-vertical document templates beyond existing stubs.

### E · Platform — **~69%** (was ~62%)
- **Up:** trial length + access rules + company lock enforcement.  
- **Still open:** CI packaging honesty gate for “stable release” language.

### A–D, G, H
- Unchanged scores from U4 unless ChatGPT lands UI work (not counted here).

---

## 4. Backend contracts (stable for frontend)

| Field / API | Meaning |
|-------------|--------|
| `company.businessType` | Active vertical id |
| `company.businessTypeLocked` | Setup completed; type must not change |
| `company.catalogPackInstalledAt` | ISO time of last successful pack install |
| `company.catalogPackKeys` | Keys installed |
| `installModulePack(id)` | Install; returns `already_installed` without `force` |
| `installModulePack(id, { force: true })` | Re-run (may duplicate preset rows) |
| `hasCatalogPackInstalled(company)` | Boolean helper |

---

## 5. Near-term board

| Pri | Owner | Item |
|-----|--------|------|
| **P0** | Shared | CI e2e + APK green on tip |
| **P1** | ChatGPT | UI: pack already installed / force confirm; locked type in Settings |
| **P1** | ChatGPT | Vertical page titles from pack labels |
| **P2** | Grok | Only if human asks: license server / trial bugs |
| **P2** | ChatGPT | Privacy UI → purge helper |

---

## 6. Explicit non-claims

- No Elite 100%  
- No fake “2000 updates”  
- Frontend a11y / Android UX not scored up until `chatgptfrontend:` commits exist  

---

## 7. After Elite Map ≥ ~95% weighted **and** CI green

Open **Horizon 2027**. Not before.
