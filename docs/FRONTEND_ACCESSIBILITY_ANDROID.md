# Frontend accessibility and Android experience standard

**Applies to:** every SA Invoice Pro frontend feature on Android/mobile, tablet and desktop.  
**Target:** WCAG 2.2 AA plus Android platform accessibility and adaptive-layout guidance. This is a product engineering target, not a claim of certification.

## 1. Visual identity and design principles

- Preserve the current SA Invoice Pro identity: existing brand mark, forest/emerald palette, green orb and established visual language.
- Do not replace the visual identity with a generic template or unrelated theme.
- Use glow, gradients, glass effects and motion selectively; functional content and controls must remain legible.
- Define reusable design tokens for colour, typography, spacing, radii, elevation, focus, motion and breakpoints.
- Validate foreground/background contrast for actual component states, including disabled, hover, focus, selected, error and overlay states.

## 2. Contrast, type and reflow

- WCAG AA text contrast target: 4.5:1 for normal text and 3:1 for large text.
- Important non-text controls, boundaries and state indicators: 3:1 contrast against adjacent colours where WCAG requires it.
- Support text resizing to 200% without loss of content or functionality.
- Reflow content at narrow viewport widths (including 320 CSS px) without unnecessary two-dimensional scrolling, except for content whose meaning requires it, such as complex data tables.
- Never use fixed-height text containers that clip enlarged text, labels, validation messages or translated content.
- Use comfortable line-height and readable body sizing; do not disable browser zoom.
- Use tabular numerals for money, balances and other aligned numeric values where suitable.
- Respect Android display-size and font-size settings; test the largest supported settings.

## 3. Touch, pointer and keyboard

- Android touch target design baseline: 48 × 48 dp for primary interactive targets, with sufficient separation to avoid accidental activation.
- WCAG 2.2 AA target-size minimum is evaluated separately; use the stronger Android target as the default design baseline.
- All swipe, drag, long-press and double-tap actions must have a discoverable single-pointer alternative (button, menu action or equivalent).
- Do not make essential functionality gesture-only, hover-only, colour-only or animation-only.
- Provide visible keyboard focus, logical tab order, semantic controls and keyboard operation for all essential desktop actions.
- Support mouse, trackpad, touch and keyboard without interaction dead ends.

## 4. Screen readers and accessible structure

- Use semantic headings, landmarks, buttons, links, labels, tables and form controls.
- Give icon-only controls accessible names that describe the action, not merely the icon.
- Announce validation errors and important asynchronous status changes through appropriate accessible live regions.
- Associate help text and errors with their fields; preserve focus sensibly after dialogs, navigation and form errors.
- Decorative graphics are hidden from assistive technology; meaningful images have useful alternative text.
- Test key journeys with Android TalkBack and a desktop screen reader where available.

## 5. Motion and visual effects

- Respect `prefers-reduced-motion` and Android's reduced-animation settings where exposed by the platform.
- Provide reduced or no motion for non-essential transitions; never rely on movement to communicate state.
- Avoid flashing, excessive parallax, looping decorative animation and motion that blocks task completion.
- Keep animation lightweight on lower-powered Android devices and avoid unnecessary layout thrashing.

## 6. Android edge-to-edge, gestures and navigation

- Account for status-bar, navigation-bar, display-cutout and IME/keyboard insets.
- Ensure fixed bottom navigation, the orb, dialogs, toasts and primary actions never sit underneath system gesture areas.
- Preserve Android system back behaviour and predictive-back compatibility where the native shell supports it.
- Do not intercept system edge gestures for app shortcuts.
- The orb may retain its agreed single-tap expand/collapse and double-tap menu behaviour, but controls must remain discoverable and have button alternatives.
- Swipe shortcuts must not conflict with scrolling, text selection, browser navigation or Android system gestures.
- Test portrait, landscape where supported, split-screen/resized windows and keyboard-open states.

## 7. Permissions and privacy

- Request permissions only when the user invokes a feature that needs them, with a short explanation before the system prompt.
- Ask only for the minimum permission needed. Never require an optional permission to use unrelated functionality.
- Prefer Android Photo Picker for user-selected images/videos and Storage Access Framework/document picker for documents instead of broad storage access.
- Request camera permission only for camera/scanning features.
- Handle denied, permanently denied, restricted and revoked permissions gracefully; explain how to continue or open system settings when appropriate.
- Treat notification preference inside the app separately from Android's runtime notification permission (including Android 13+).
- Never claim to know a permission state unless it is obtained from the platform.

## 8. App lock and device authentication

- App Lock is distinct from account sign-in, subscription entitlement and Android device screen lock.
- If implemented in the Android/native shell, use the platform biometric prompt with device-credential fallback when supported and allowed by the selected authenticator policy.
- Do not implement a web-only PIN overlay and describe it as equivalent to OS-backed biometric/device authentication.
- Provide configurable inactivity behaviour (proposed choices: immediate, 5, 15 or 30 minutes) and lock on backgrounding if enabled.
- Keep authentication secrets in platform-appropriate secure storage; never store raw PINs or credentials in localStorage.
- On unlock, restore the same authorised session and workspace; do not clear data, sign the user out or require licence reactivation merely because App Lock engaged.
- Define behaviour for biometric enrolment changes, device credential removal, unavailable hardware, cancellation and failed attempts before release.
- Do not attempt to control or replace Android's own screen-lock setting. The app may require the device to have a secure lock configured if its security policy depends on device credentials.

## 9. Responsive parity

Every feature must have a deliberate mobile and desktop design:
- Android: thumb reach, touch targets, adaptive forms, safe insets, readable cards, practical data entry and native permission/auth flows.
- Desktop: efficient navigation, wider information density, keyboard access, tables, mouse/trackpad interactions and common viewport sizes.
- Tablet/resizable windows: use adaptive breakpoints and content-driven layouts, not a single fixed phone/desktop switch.
- Never hide a critical action on one platform without providing an equivalent route.

## 10. Required verification

For a meaningful UI change, record the actual checks performed:
- Android phone viewport and real-device/emulator checks where available.
- Desktop common viewport checks and resized-window behaviour.
- Keyboard-only operation and visible focus.
- Screen reader checks for key journeys.
- Text enlargement/display scaling and narrow reflow.
- Contrast checks on real states.
- Reduced-motion behaviour.
- Permission grant/deny/revoke paths for affected features.
- System bars, keyboard, back navigation and gesture conflict checks.
- Existing unit, build and relevant E2E tests.

A checklist is not evidence of a test. Mark checks as passed, failed, not run or not applicable, and include the tested commit/build.
