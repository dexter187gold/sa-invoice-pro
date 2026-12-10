# Elite Map — UX / Action system wave (11 Dec 2026)

## Binary note (user message)

Input: `0101011010101000101010111011010` (31 bits)

| Read | Value |
|------|--------|
| Integer | `726947290` (`0x2b5455da`) |
| 8-bit padded | bytes → non-text (`V` + high bytes) — not a plain ASCII string |
| 7-bit groups | not a clean English word |

**Conclusion:** not a readable phrase; treat as numeric fingerprint `726947290` / `0x2b5455da` unless a different bit-width encoding is specified.

## What shipped this wave

| Layer | Status |
|-------|--------|
| `ActionMenu` (overflow ⋯ menus) | **Done** |
| `ActionToolbar` (page primary/secondary/more) | **Done** |
| `styles.action-system.css` (buttons, nav, focus, safe-area) | **Done** |
| Global btn radius / focus / primary depth | **Done** |
| Bottom nav blur + active state | **Done** |
| Wire every page to ActionToolbar | **Partial** (system ready; adopt page-by-page) |
| Full rewrite of every `src/` file | **Out of scope** (not done; not honest) |

## Elite Map additions

### H · UX system (new group)

| Module | Front | Back | Status |
|--------|-------|------|--------|
| Action menu primitive | Done | n/a | Shared component |
| Action toolbar primitive | Done | n/a | Shared component |
| Action-system CSS | Done | n/a | Imported from main |
| Page-by-page ActionToolbar adoption | Partial | n/a | Invoices, Tickets, Clients next |
| Nav IA labels consistency | Partial | n/a | shellNav |
| Keyboard shortcuts surface | Partial | n/a | Command palette exists |

### Execution rule (unchanged)

Complete **one module fully** before the next. This wave adds **H · UX system** without reopening closed World Domination vanity packs.

## Next practical adoptions

1. Clients / Invoices / Tickets page headers → `ActionToolbar`  
2. Row ⋯ menus → `ActionMenu` (edit, archive, portal hide, delete)  
3. Keep dense job kanban restore as separate Elite **B** item  
