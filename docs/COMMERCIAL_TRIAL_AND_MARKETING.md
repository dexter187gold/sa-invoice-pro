# SA Invoice Pro — 7-day commercial trial & marketing plan

**Date:** 15 December 2026 · **App:** 6.83.x · **Production:** https://sa-invoice-pro.pages.dev/

---

## 1. Trial product (stable)

| Rule | Behaviour |
|------|-----------|
| **Length** | **7 days** from first workspace open (`trialStartedAt`) |
| **Access** | **Full multi-desk surface** while `trialDaysLeft > 0` |
| **After trial** | Core desk remains usable (soft). Banner pushes **donate** or activate licence |
| **Hard lock** | **No** — avoids data panic and support fires |
| **Donate** | Optional; does not auto-licence (honesty) |

**Code:** `ALPHA_TRIAL_DAYS = 7` in `src/lib/license.js` · `canAccessPath` full trial in `src/lib/accessControl.js` · banner in `SoftLicenseBanner.jsx`.

---

## 2. Positioning

**One-liner:**  
*South African invoices, quotes, and job cards — offline-first, VAT-ready, free to try for 7 full days.*

**Audience**
1. Solo IT / repair techs  
2. Small workshops & field service  
3. Side-hustle traders needing professional PDFs  

**Promise**
- Work offline on the device  
- Job cards → invoice in one flow  
- Client portal & WhatsApp-friendly PDFs  
- Try everything for 7 days; support the project if it helps  

---

## 3. Go-to-market (30 days)

### Week 1 — Soft launch
- Post to personal LinkedIn + Facebook business groups (Gauteng / national SME)  
- 10 warm DMs to past customers / techs  
- Pin trial + donate message in WhatsApp status  

### Week 2 — Proof
- 3 short screen recordings: create invoice · job card · client portal  
- Collect 3 tester quotes (even informal)  

### Week 3 — Community
- Reddit r/southafrica / r/smallbusiness (value-first, not spam)  
- Local Facebook: “IT support SA”, “Small business owners SA”  

### Week 4 — Iterate
- Fix top 3 tester complaints  
- Publish “what we fixed” post  
- Keep donate path visible, never guilt-trip  

---

## 4. Channel copy (ready to paste)

### LinkedIn / Facebook
> SA Invoice Pro is open for testers.  
> Full desk for **7 days** — invoices, quotes, job cards, VAT, WhatsApp PDFs.  
> Built for South African small businesses. Offline-friendly.  
> Try it: https://sa-invoice-pro.pages.dev/  
> If it saves you time, a small donation keeps the project alive.

### WhatsApp status / short
> 7-day full trial → SA invoices & job cards  
> https://sa-invoice-pro.pages.dev/  
> Like it? Donate from Licence → Support ☕

### X / Twitter
> Full SA invoicing desk free for 7 days. Job cards, VAT, client portal.  
> https://sa-invoice-pro.pages.dev/ · Support optional ☕

---

## 5. Ad creative brief (for generated media)

| Asset | Message | Visual |
|-------|---------|--------|
| Hero | “Invoices & job cards for SA SMEs” | Clean desk UI, green accent, ZAR |
| Trial | “7 days full access — no card required” | Calendar “7” + app chrome |
| Donate | “Keep the project alive” | Coffee / heart + honest copy |
| Feature | “Job card → invoice in one flow” | Ticket + invoice motif |

Tone: professional, local, not Silicon Valley hype.

---

## 6. Success metrics (simple)

- Testers who complete **one real invoice PDF**  
- Return visits after day 3  
- Donate clicks from banner  
- Critical bugs filed (fix within 48h)  

---

## 7. Stability rules while marketing

1. Trial must not wipe data when it ends  
2. Banner always offers Licence + Donate  
3. CI green preferred before large paid ads  
4. Never claim “free forever” if trial is 7 days  
