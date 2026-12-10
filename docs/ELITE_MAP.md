# Elite Map — unfinished & continuous work (from 2026 → 2027)

Prior roadmaps (critical beta, SME modules, World Domination priority pack) are treated as **closed for pilot scope**. Remaining depth lives here, split by **business type → module → front/back**.

## How to read progress

| Tag | Meaning |
|-----|--------|
| **Done** | Shipped and used on pilot path |
| **Partial** | Code exists; needs wire-up, polish, or portal/server |
| **Open** | Not started or blocked |

---

## Cross-cutting (all business types)

### Clients
| Area | Front | Back |
|------|-------|------|
| CRUD / edit | **Done** (edit restored Dec 2026) | **Done** (IndexedDB put) |
| Account codes | **Done** | **Done** |
| Soft-delete / merge | **Done** | **Done** |
| Portal magic link + PIN | **Partial** | **Partial** (cloud) |

### Job cards / tickets
| Area | Front | Back |
|------|-------|------|
| Kanban + Snipe | **Done** | **Done** |
| Print / PDF share | **Partial** (share path) | **Partial** |
| Attachments photos/docs | **Partial** | **Partial** (OPFS) |
| Multi-job → invoice | **Done** | **Done** |
| Auto-match tickets ↔ invoice | **Partial** (helper) | **Open** UI |
| Client approval via portal | **Partial** (helper) | **Partial** (local) |
| Short refs (`C0001-J0003`) | **Partial** | **Partial** |

### Invoices / quotes
| Area | Front | Back |
|------|-------|------|
| PDF + logo | **Done** | **Done** |
| Attach job card on send | **Open** | **Open** |
| Payment return mark-paid | **Partial** | **Partial** |

### Themes / CSS
| Area | Front | Back |
|------|-------|------|
| Light + Dark only | **Done** | n/a |
| Legacy themes archive | **Done** (`themes.legacy.js`) | n/a |
| Mobile/desktop responsive | **Partial** (`styles.responsive-2027.css`) | n/a |

### Platform
| Area | Front | Back |
|------|-------|------|
| CI e2e / APK / Windows | **Partial** | CI must stay green |
| Live payment webhooks | **Open** | **Open** |
| Authenticode / Play Store | **Open** | External |

---

## By business type (module depth)

### IT / MSP (`it_msp`)
- **Invoices / Quotes / Clients / Settings**: Done (pilot)
- **Tickets / Documents (64+ templates) / Products**: Done–Partial
- **WhatsApp inbound packs**: Partial–Done
- **CSS / nav**: Partial (responsive)

### Retail, Trades, Auto, Consulting, Hospitality, Beauty, Medical, Legal, …
- **Catalog packs + document stubs**: Done (install packs)
- **Vertical-specific workflows** (POS barcode, GPS, EMP201, etc.): **Open** → Elite
- **Front**: presets UI Partial · **Back**: same IndexedDB core

### Other / General
- Core desk only · Elite: optional light vertical packs

---

## File inventory note

Repo `src/` holds core pages, `desk*.js` helper libraries (many optional/unwired), vertical `*Catalog.js`, portal, license, backup/OPFS. Elite work prioritises **wiring helpers into UI** and **portal/server** over new pad modules.

## 2027 integration suggestions (owner)
1. Live Paystack/PayFast webhook reconciliation  
2. Portal quote + job approval as default path  
3. Account-code-first numbering on all PDFs  
4. Offline queue metrics + conflict UI  
5. SA bank statement auto-match confidence  
6. POPIA export pack one-click  
7. Technician field mode (mobile-first job + camera)  
8. Multi-staff seats with role matrix  
9. Public read-only accountant API  
10. Store listings once CI packaging is green  
