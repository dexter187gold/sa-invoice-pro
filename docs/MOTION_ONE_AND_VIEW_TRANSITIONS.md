# Motion One · View Transitions API · SA Invoice Pro

**Date:** 14 December 2026 · **App:** 6.83.x

---

## 1. Motion One (checked)

| Fact | Detail |
|------|--------|
| **What it is** | Lightweight animation library from the Motion One / Motion project (successor path to early Motion One packages). |
| **Typical packages** | `motion` (React), `@motionone/dom`, `@motionone/animation` |
| **Rough cost** | ~3–8 KB gzipped for core DOM; React bindings higher |
| **Strengths** | WAAPI-based, small, sequenced timelines, spring helpers |
| **Weaknesses** | Still a dependency; overlaps CSS for 90% of desk UI needs |

### Verdict for SA Invoice Pro

**Do not add Motion One as a default dependency yet.**

Reasons:
1. Pilot desk already has CSS motion (`styles.motion.css`) + orb keyframes.
2. Offline PWA + Android WebView prefer fewer runtime deps.
3. Most needs are enter/exit/press — pure CSS wins.

**Revisit Motion One only if** you need multi-step JS timelines (e.g. onboarding coach marks) that CSS cannot express cleanly.

---

## 2. View Transitions API (explored)

| Fact | Detail |
|------|--------|
| **What it is** | Browser API: `document.startViewTransition(callback)` snapshots old/new UI and cross-fades |
| **Support** | Chromium strong; Safari improving; older Android WebViews may no-op |
| **SPA use** | Wrap DOM updates (including React route commits) in `startViewTransition` |
| **CSS** | `::view-transition-old(root)` / `::view-transition-new(root)` |

### What we shipped

- `src/lib/viewTransitions.js` — `supportsViewTransitions`, `withViewTransition`, `navigateWithTransition`
- CSS hooks in `styles.motion.css` for root cross-fade when active
- Safe fallback: runs the callback with no animation if unsupported

### Usage pattern

```js
import { navigateWithTransition } from '../lib/viewTransitions'
// navigateWithTransition(nav, '/invoices')
```

Or CSS-only progressive enhancement as browsers expand same-document support.

---

## 3. Stack decision (locked for Elite Map)

```
CSS motion utilities  →  default
View Transitions API  →  progressive enhancement
Motion One            →  optional later, not default
Framer / GSAP         →  out of scope for pilot
```

---

## 4. Related product work in this batch

- Invoice WhatsApp share attaches **linked job PDF** when `ticketId` set
- `invoice.created` / `updated` / `status_changed` / `paid` webhooks on save
- Portal magic link **retry** (3 attempts) + clearer errors
- POPIA **retention purge scan** helper (soft anonymise aged clients)
- `PageFade` uses `motion-fade-in`
