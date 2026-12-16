# SA Invoice Pro — verified API and integration contracts

This document records only contracts verified against implementation and tests. Do not add speculative endpoint names or payload shapes.

## Contract register

| Area | Contract / source file | Status | Last verified commit | Notes |
|---|---|---|---|---|
| Business type lock | `src/lib/businessTypeLockBackend.js` | Implemented; backend-owned | `3853f3b7f183fd0ff1788c8909a18c3ca2b607e9` | Pure helper guard; confirm every persistence path and server adapter before treating it as full end-to-end enforcement. |
| Company save path | Current implementation in repository; see latest Grok commits | In progress / verify | `9ab54856a5883e1a8437c4fdd63cc47b3719543c` | Grok reports saveCompany enforcement. Inspect implementation/tests before frontend relies on exact errors or payload shape. |

## Contract change template

For each verified integration, record:
- Feature and owner.
- Exact implementation file(s) and test file(s).
- Request/event shape and response shape, including optional fields.
- Validation and error behaviour.
- Authentication/authorization requirements.
- Offline, retry and idempotency behaviour.
- Backwards compatibility and migration notes.
- Commit SHA and pull request.
- Frontend consumer and integration test.

## Rule

A name in a roadmap, UI mockup or handover note is not an API contract. Verify the implementation and tests before wiring frontend behaviour.
