# SA Invoice Pro — integration status

**Baseline date:** 16 December 2026  
**Baseline main SHA:** `9ab54856a5883e1a8437c4fdd63cc47b3719543c`

| Integration | Owner | Status | Next verification |
|---|---|---|---|
| Business type lock persistence | Grok | Recent implementation; end-to-end scope must be verified | Trace company save, IndexedDB/cloud persistence, sync and tests |
| Frontend vertical setup/selection | Shared | Existing vertical feature commits observed | Confirm frontend state matches persisted lock after reload and account restore |
| Android app lock | Shared (native backend integration + frontend UX) | Not implemented by this handover | Inspect Capacitor/Tauri/native capabilities and secure storage |
| Android permissions and photo/document selection | ChatGPT frontend with native integration coordination | Audit pending | Inspect current attachment and permission paths |
| Android/desktop responsive accessibility | ChatGPT | Standards documented; code audit pending | Run viewport, keyboard, TalkBack and scaling checks |
| Product screenshot capture | ChatGPT | Workflow documented; captures pending | Capture actual screens with synthetic data after UI baseline |
| Production deployment | Owner-controlled | Not performed by this documentation PR | Check Actions and target deployment separately when requested |

## Status vocabulary

- **Verified working:** implementation and relevant test evidence exist.
- **Implemented, not fully verified:** code exists but required integration checks remain.
- **In progress:** actively being implemented.
- **Blocked:** dependency or access prevents progress; name the blocker.
- **Not started:** no implementation yet.
- **Failed:** a specific test or runtime path is known to fail; link the evidence.

Never label a feature “working” solely because its code has been committed.
