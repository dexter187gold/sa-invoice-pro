# View Transitions API — deep dive (SA Invoice Pro)

**Date:** 15 December 2026 · **App:** 6.83.x  
**Code:** `src/lib/viewTransitions.js` · CSS: `src/styles.motion.css`

---

## 1. What problem it solves

Classic SPAs change routes by swapping React trees instantly. That feels abrupt.

The **View Transitions API** lets the browser:

1. **Snapshot** the current screen (old state)
2. Run your DOM / React update
3. **Snapshot** the new screen
4. **Animate** between the two snapshots (default: cross-fade)

You do **not** hand-animate every pixel. The browser owns the transition layer.

---

## 2. Core API

```js
// Feature detect
if (document.startViewTransition) {
  const transition = document.startViewTransition(async () => {
    // Mutate the DOM / trigger React navigation here
    await updateUi()
  })

  // Optional lifecycle
  transition.ready      // pseudo-elements are live
  transition.finished   // animation done or skipped
  transition.skipTransition() // abort animation, keep final DOM
}
```

### CSS hooks

| Selector | Role |
|----------|------|
| `::view-transition` | Root transition group |
| `::view-transition-group(name)` | Group for a named element |
| `::view-transition-image-pair(name)` | Old + new pair |
| `::view-transition-old(name)` | Old snapshot |
| `::view-transition-new(name)` | New snapshot |

Default name for the whole page is `root`.

```css
::view-transition-old(root) { animation-name: fade-out; }
::view-transition-new(root) { animation-name: fade-in; }
```

### Named elements (list → detail morph)

```js
// On list card
el.style.viewTransitionName = 'invoice-card'

// On detail header (same name)
header.style.viewTransitionName = 'invoice-card'
```

The browser can then **morph** the card into the header instead of only fading the whole page.

---

## 3. Browser support (practical)

| Engine | Same-document SPA | Notes |
|--------|:-----------------:|-------|
| **Chromium** (Chrome, Edge, Samsung) | Strong | Primary target |
| **Safari** | Improving | Check version; still progressive |
| **Firefox** | Limited / flags | Expect no-op fallback |
| **Android WebView** | Mixed | Older = no-op — **must** fall back |
| **Capacitor / APK shell** | Depends on WebView | Never require VT for UX |

**Rule for SA Invoice Pro:** always treat VT as **progressive enhancement**. Navigation and UI must work with zero animation.

---

## 4. SPA pattern (React Router)

React does not wait for paint inside `navigate()` the way a full page load does. The reliable pattern:

```js
import { navigateWithTransition } from '../lib/viewTransitions'

const nav = useNavigate()
// Instead of nav('/invoices')
navigateWithTransition(nav, '/invoices')
```

Under the hood:

```js
document.startViewTransition(() => {
  navigate('/invoices')  // React schedules update
})
```

For async data, keep the callback short; load data after the route mounts.

### When *not* to wrap

- Typing in inputs / rapid filter keystrokes
- Drag operations
- Background IndexedDB writes
- Anything that must feel instant and frequent

Use VT for **meaningful place changes**: route changes, opening a full-screen panel, major mode switches.

---

## 5. What SA Invoice Pro ships today

| Piece | Path |
|-------|------|
| Helpers | `src/lib/viewTransitions.js` |
| Root fade CSS | `src/styles.motion.css` (`saVtFadeIn` / `saVtFadeOut`) |
| Reduced motion | Animations disabled under `prefers-reduced-motion` |
| Capability probe | `viewTransitionCapability()` |
| Named element helper | `setViewTransitionName(el, name)` |

### Public helpers

| Function | Purpose |
|----------|---------|
| `supportsViewTransitions()` | Feature detect |
| `withViewTransition(fn)` | Generic wrap |
| `navigateWithTransition(nav, to, opts)` | Router navigation |
| `setViewTransitionName(el, name)` | List↔detail morph names |
| `armViewTransitionClass(on)` | Temporary `<html>` class |
| `viewTransitionCapability()` | Diagnostics object |

---

## 6. Recommended rollout (desk)

| Phase | Scope |
|-------|--------|
| **Now** | Use `navigateWithTransition` on primary shell links (Invoices, Clients, Jobs, Settings) |
| **Next** | Named transition on invoice row → invoice edit header (`view-transition-name: inv-hero`) |
| **Later** | Modal / sheet open via VT only if Chromium share is high enough in analytics |

Do **not** depend on VT for Android pilot success criteria.

---

## 7. Accessibility

Always respect:

```css
@media (prefers-reduced-motion: reduce) {
  ::view-transition-old(root),
  ::view-transition-new(root) {
    animation: none !important;
  }
}
```

Already present in `styles.motion.css`.

---

## 8. Relation to Motion One / CSS motion

| Layer | Role |
|-------|------|
| **CSS utilities** (`motion-fade-in`, etc.) | In-page enter/exit |
| **View Transitions** | Page / route level |
| **Motion One** | Not required for VT |

VT is a **browser platform** feature. It does not replace button press feedback or list stagger — those stay in CSS.

---

## 9. Quick test checklist

1. Chrome desktop: navigate Invoices → Clients — soft cross-fade
2. `prefers-reduced-motion: reduce` — no fade
3. Unsupported browser — instant navigate, no console errors
4. Double-click nav spam — no stuck overlay / frozen UI

---

## 10. Decision

**Adopt as progressive enhancement.**  
Helpers + CSS are in-repo. Wire `navigateWithTransition` on high-traffic nav when polishing shell UX. Never block pilot on WebView support.
