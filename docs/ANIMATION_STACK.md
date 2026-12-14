# SA Invoice Pro — Animation stack guidance

**Date:** 14 December 2026 · **App:** 6.83.x  
**Goal:** Smooth, professional motion without bloating the offline PWA.

---

## Recommendation (pilot → stable)

| Approach | Bundle cost | Offline | Verdict for SA Invoice Pro |
|----------|------------:|:-------:|----------------------------|
| **CSS utilities** (`styles.motion.css` + component keyframes) | ~0–2 KB | Excellent | **Primary — use this** |
| **View Transitions API** (same-document) | 0 | Excellent | **Secondary** for route fades when widely green |
| **Motion One** (`motion`) | ~3–5 KB | Good | Optional if JS sequencing is required |
| **Framer Motion** | ~30–40 KB+ | Good | **Avoid** for pilot desk — overkill |
| **GSAP** | ~20–50 KB | Good | **Avoid** unless marketing microsite |
| **Anime.js** | ~10 KB | Good | Optional experiments only |
| **Lottie** | Asset-heavy | OK | Splash / brand only, not every page |

**Decision:** Stay on **CSS-first motion**. The green orb, page fades, and action menus already use native transitions. Heavy libraries hurt install size, Android WebView, and low-end SA devices.

---

## What shipped

- `src/styles.motion.css` — fade / slide / scale / stagger / press / expand / soft pulse
- Imported from `main.jsx`
- Orb rails already animate expand/collapse with cubic-bezier spring

### Utility classes

| Class | Use |
|-------|-----|
| `motion-fade-in` | Cards, dialogs |
| `motion-slide-up` | Lists, sheets |
| `motion-scale-in` | Modals, toasts |
| `motion-stagger` | Child list enter |
| `motion-pressable` | Buttons / orb |
| `motion-lift` | Desktop hover cards |
| `motion-expand` + `is-open` | Collapsible panels |
| `motion-pulse-soft` | Attention on CTA |

Always honour `prefers-reduced-motion` (built into the utility sheet).

---

## Other product suggestions (aligned with Elite Map)

1. **Invoice status webhooks** — fire `invoice.status_changed` on save (parity with job status webhooks).
2. **Attach job PDF with invoice WhatsApp share** — one share sheet, both files.
3. **Portal PIN reliability** — retry + clearer errors when cloud is offline.
4. **View Transitions** for route changes once CI is green (progressive enhancement).
5. **Retention purge job** (POPIA) — scheduled soft anonymise of aged closed records.
6. **CI green gate** — treat packaging red as blocking “stable release” language.
7. **Traditional layout polish** — action toolbar parity on side-nav mode.
8. **Offline queue badge** on Technician mode when media upload is pending.

---

## When to reconsider a JS library

Only if **all** are true:

- Design requires coordinated multi-step timelines not expressible in CSS
- Bundle budget still allows APK under target
- Reduced-motion fallback is implemented

Until then: **extend `styles.motion.css` and component-local keyframes**.
