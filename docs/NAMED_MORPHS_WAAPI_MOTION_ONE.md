# Named morphs · Web Animations API · Motion One

**Date:** 15 December 2026 · **App:** 6.83.x  
**Honest scope:** research + small helpers only — no fake “100% polish” claims.

---

## 1. Named-element morphing (View Transitions)

### Technique

1. On the **outgoing** UI (e.g. invoice row), set:
   ```js
   el.style.viewTransitionName = 'inv-42'
   // or React: style={viewTransitionNameStyle(morphName('inv', id))}
   ```
2. Call `startViewTransition` / `navigateWithTransition`.
3. On the **incoming** UI (invoice edit header), set the **same** name.
4. Clear names on unmount so they don’t clash on the next transition.

The browser snapshots both boxes and interpolates size/position (morph), while the rest of the page can still cross-fade via `root`.

### Helpers in repo

| Helper | File |
|--------|------|
| `setViewTransitionName(el, name)` | `src/lib/viewTransitions.js` |
| `viewTransitionNameStyle(name)` | same |
| `morphName('inv'\|'job'\|'cli'\|'quote', id)` | same |
| Root fade CSS | `src/styles.motion.css` |

### Pitfalls

- **Unique names** per visible morph pair (never two live elements with the same name).
- **Clear on unmount** or the next page keeps a stale name.
- **Unsupported browsers** ignore names — UI must still navigate correctly.
- **Reduced motion:** keep CSS that disables VT animations.

### Not done yet (realistic)

Wiring `morphName('inv', id)` on Invoices list rows + InvoiceEdit header is a **follow-up UI pass**, not claimed Done on Elite Map until merged into those pages.

---

## 2. Web Animations API (WAAPI)

### What it is

Native browser API: `element.animate(keyframes, options)` → returns an `Animation` with `play()`, `pause()`, `finished`, `cancel()`.

Same engine CSS transitions/animations use, but **imperative** from JS.

### When to use vs CSS

| Prefer | Use case |
|--------|----------|
| **CSS** (`styles.motion.css`) | Hover, enter classes, orb, layout |
| **WAAPI** | One-shot feedback after an action, sequenced steps, cancel mid-flight |
| **View Transitions** | Route / full-page place change |

### Helpers in repo

| Helper | File |
|--------|------|
| `supportsWebAnimations()` | `src/lib/webAnimations.js` |
| `animateElement(el, keyframes, opts)` | same |
| `fadeSlideIn(el)` | same |
| `pressPulse(el)` | same |
| `cancelAnimations(el)` | same |

### Support

Excellent in modern Chromium/Safari/Firefox. Still feature-detect for ancient WebViews.

---

## 3. Motion One / `motion` package (checked again)

| Package | npm latest (probe) | Role |
|---------|-------------------|------|
| **`motion`** | 15.x | Modern Motion library (JS + React) |
| **`@motionone/dom`** | 10.x | Earlier Motion One DOM package |
| **`motion-dom`** | 15.x | Internal/companion |

### What Motion One was

A small, WAAPI-first animation library (Matt Perry / Motion). The ecosystem has continued under the **`motion`** package name with React bindings (`motion/react`).

### Bundle / cost

- Core DOM: still marketed as small vs Framer Motion.
- React `motion` is larger than pure CSS; not free on APK / low-end devices.

### Verdict for SA Invoice Pro (unchanged, reconfirmed)

| Decision | Reason |
|----------|--------|
| **Do not add `motion` / `@motionone/*` as a default dependency** | CSS + VT + thin WAAPI helpers cover pilot |
| **Revisit only if** | Product needs complex JS timelines (coach marks, multi-step demos) and bundle budget allows |

We are **not** installing Motion packages in this update.

---

## 4. Stack (locked)

```
CSS motion utilities     → default in-page motion
View Transitions         → route / place change (progressive)
Named VT morphs          → optional list↔detail (helpers ready, page wiring later)
WAAPI thin helpers       → imperative one-shots
Motion / Motion One pkg  → not default
Framer / GSAP            → out of scope for pilot
```

---

## 5. What this commit does *not* claim

- Does not wire morph names on Invoices/Tickets list UI yet  
- Does not add npm animation dependencies  
- Does not mark Elite Map 100%  
- Does not claim Android WebView VT parity  
