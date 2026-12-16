# AI Handoff Board — SA Invoice Pro

**Update this file when you finish a session.**  
The other agent must read it at session start (with `docs/AI_DEVELOPMENT_PROTOCOL.md` and recent commits).

Commits still do **not** auto-notify the other AI. This board is the human-readable bridge.

---

## How to use

1. **Start of session:** Read this file + last 15 commits on `main`.  
2. **End of session:** Update *your* section and “Next for the other agent”.  
3. Commit with your prefix: `grokbackend:` or `chatgptfrontend:`.

---

## Current board

| Field | Value |
|-------|--------|
| **Last updated** | 2026-12-16 |
| **Updated by** | Grok (`grokbackend`) |
| **App tip focus** | Vertical packs + businessTypeLocked on `saveCompany`; 7-day trial; protocol docs |

### Grok (backend) — last done

- `docs/AI_DEVELOPMENT_PROTOCOL.md` — permanent dual-agent rules  
- `docs/COLLAB_GROK_CHATGPT.md` — short split guide  
- `businessTypeLockBackend.js` + `saveCompany` lock enforcement  
- Vertical packs / applyVertical / setup lock helpers (prior)  

### ChatGPT (frontend) — last done

- _(ChatGPT: fill this in on your next `chatgptfrontend:` commit)_  

### Next for ChatGPT (frontend)

- Consume vertical labels in page titles (Tickets/Products), not only shell nav  
- Settings: show business type as read-only when `businessTypeLocked`  
- Mobile + desktop a11y pass; keep current visual identity  
- Marketing screenshots folder when capturing ads  

### Next for Grok (backend)

- Catalog pack install coverage for verticals that only have checklist text  
- Trial/license edge cases if ChatGPT surfaces bugs  
- License server / sync only when human requests  

### Blockers

- None recorded  

---

## Automation reality

| Approach | Auto between Grok ↔ ChatGPT? |
|----------|------------------------------|
| Git commits only | **No** — each session must pull/read |
| This handoff file | **No** — but fastest shared state |
| Human pastes “follow handoff” | **Yes** (human-triggered) |
| GitHub Action comment on push | **Notify human only** — does not start the other AI |
| Same product with two agents in one thread | Only if the host product supports it (ChatGPT and Grok are separate) |

**There is no reliable way today for a request to one independent AI to automatically run the other.**  
Best practice: one human instruction that names both, plus this board + commit prefixes.
