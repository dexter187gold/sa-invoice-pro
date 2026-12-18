# Orb navigation — backend contract (Grok)

**For:** ChatGPT frontend orb rebuild  
**Module:** `src/lib/orbNavCatalog.js`  
**Commit prefix:** `grokbackend:`

## API

```js
import { getOrbNavCatalog, ORB_CATEGORIES } from '../lib/orbNavCatalog'
import { readAccessStatus } from '../lib/accessControl'

const status = await readAccessStatus()
const { categories, items } = getOrbNavCatalog({
  status,
  isOwner: !!(user?.isOwner || user?.role === 'owner'),
  businessTypeId: company?.businessType, // optional
})
```

## Shape

```text
categories[]: {
  id, icon, label, order,
  items[]: { id, to, icon, label, categoryId, primary?, end? },
  primaryItems[]  // large chips inside category drill-in
}
```

## Frontend rules (do not re-implement licence logic in the orb)

1. Slide-up menu **must** use `getOrbNavCatalog` — do not hard-code route lists in OrbNavigation.
2. Category grid → drill-in uses `category.items`; **Back** returns to categories.
3. Expanding shortcut icons = `primaryItems` **inside** the open category only (not left/right of the orb on the desk).
4. Hide empty categories (already filtered).
5. Owner-only paths already gated via `canAccessPath`.

## Licence

All path visibility uses `accessControl.canAccessPath` (plan + 7-day trial + soft post-trial core).

## Vertical labels

Ticket/product/client labels follow `getVerticalPack` when `businessTypeId` or `localStorage sa_business_type` is set.
