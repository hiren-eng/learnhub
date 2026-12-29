# Open content decisions

Everything in the feedback doc that the dev team **cannot** decide. Each row says
who owns it, what happens today without it, and the exact file to edit when the
answer arrives. Nothing here blocks the build — the pages ship with either real
copy or an honest omission, never with invented facts.

Source: `learnhub-platform-feedback.md` (Hiren Joshi).

> **⚠ One command still owed to production.** The launch seed has been run (tag
> taxonomy, both membership plans, the five spaces, the funnel-agnostic pinned
> post), but the placeholder members, their posts and the three placeholder
> courses are **still in the live database** and still render in the community
> wins strip on `/` and `/pricing`. Clear them with:
>
> ```bash
> npm run purge:demo -- --dry     # what would go
> npm run purge:demo -- --yes     # remove it
> ```
>
> A snapshot of everything it deletes is written to `backups/` beforehand. The
> leftover `book-club` space (another demo artifact) is removed from
> `/community/settings` → Spaces.

---

## 1. Blocks launch

| # | Decision | Owner | State today | Where it lands |
|---|---|---|---|---|
| 1 | **Real SEO/AEO/GEO course content** — names, descriptions, lesson lists, free/paid split | Hiren | `npm run seed` creates no courses at all rather than placeholders. ⚠ The **production database still holds the three placeholder courses** until someone runs `npm run purge:demo -- --yes` (see the banner above). | Copy `content/courses.example.json` → `content/courses.json`, fill it, `npm run seed`. Or build them in `/admin/courses`. |
| 2 | **Platform brand name** — is "LearnHub" final? | Hiren | "LearnHub" is used in the header, browser tab, emails and footer. | `BRAND.name` in `src/lib/site-content.ts` — one edit changes every surface. |
| 3 | **Hero headline** — exact wording | Hiren | Placeholder in the doc's own direction: "Learn SEO, AEO & GEO from someone who's run it for real brands." | `HERO` in `src/lib/site-content.ts`. |
| 4 | **Authority numbers** — years, team size, client verticals | Hiren | Shows the doc's example figures (10+ years, 27 people, BFSI/D2C/SaaS/healthcare). **Confirm before ad spend** — these are public claims. | `AUTHORITY_STATS` in `src/lib/site-content.ts`. |
| 5 | **12-month bonus** — 1:1 call, or an audit? | Hiren | Pricing shows "A 1:1 session with Hiren & Abhishek (or a full audit — final call TBD)". | `PLANS[1].bonus` in `src/lib/site-content.ts`, and the `12 months` row in `prisma/seed.mjs`. Re-run `npm run seed`. |
| 6 | **Abhishek's surname** | Hiren | Byline reads "Abhishek". | `content/founders.json` (read by both the marketing pages and the seed). |

## 2. Needed before ad spend

| # | Decision | Owner | State today | Where it lands |
|---|---|---|---|---|
| 7 | **Guarantee / refund policy** — do we have one, and what is it? | Hiren | Nothing is shown. `GUARANTEE` is `null` on purpose: an invented refund promise is a liability, not a conversion aid. The FAQ answer says the written policy is being confirmed. | `GUARANTEE` and the refund FAQ entry in `src/lib/site-content.ts`. |
| 8 | **₹99 AI Visibility Audit relationship** — does the audit credit toward membership, or are they separate funnels? | Hiren | No note on `/pricing`. `AUDIT_TRIPWIRE_NOTE` is `null`. | `AUDIT_TRIPWIRE_NOTE` in `src/lib/site-content.ts`. If it credits, checkout needs a discount path too — flag it back to dev. |
| 9 | **Founder photos** | Hiren / Abhishek | Byline and hero fall back to initials. | Upload on each founder's own profile at `/community/profile` — the byline, the webinar host and the hero all read from that account. |
| 10 | **First workshop details** — title, date/time, promise, capacity | Hiren | `/webinars` shows its empty state; no landing pages exist yet. | `/admin/webinars` → **New session**. Its ad URL is `/workshops/<slug>`. |
| 11 | **Razorpay live keys** — now blocks *all* selling, not just paid workshops | Dev + Hiren | Razorpay is the only gateway: memberships, paid courses and paid workshops all run through it. Without keys, checkout answers honestly ("payments aren't switched on yet") and a paid workshop still records the lead — nothing is given away free. | `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` in `.env`, then add the webhook (`/api/webhooks/razorpay`, events `payment.captured` + `order.paid` + `payment.failed`) in the Razorpay dashboard and put its secret in `RAZORPAY_WEBHOOK_SECRET`. |

## 3. Confirm, but not blocking

| # | Decision | Owner | State today | Where it lands |
|---|---|---|---|---|
| 12 | **Primary CTA** — "Explore courses" or "Join the community"? | Hiren | "Explore courses" → `/courses`, on the hero and the footer CTA (one action, both places). | `PRIMARY_CTA` in `src/lib/site-content.ts`. |
| 13 | **Founder job titles** | Hiren | "Founder · SEO & AI visibility" / "Co-founder · Paid & analytics". | `content/founders.json`, or each founder's profile headline (the profile wins). |
| 14 | **Enrolment counter threshold** | Hiren | Course cards show "September cohort now open" until a course passes 25 enrolments, then switch to the real count. | `ENROLMENT_DISPLAY_THRESHOLD` / `COHORT_LABEL` in `src/lib/site-content.ts`. |
| 15 | **Community seeding** (process, not build) | Hiren + Abhishek + early members | The seed creates real spaces and one funnel-agnostic pinned post, and invents no members or posts. ⚠ The production database still carries the demo personas until the purge is run (banner above). | Post real content for 1–2 weeks before any paid traffic — see feedback §3. |
| 16 | **When to give SEO / AEO-GEO their own Spaces** | Hiren | Launch set is General · Announcements · Wins · Questions · Feedback. | `/community/settings` → Spaces. No rebuild needed. |
| 17 | **Google Ads vertical** | Hiren | Pre-wired and switched off (`isActive: false`). | Flip `isActive` on the `google-ads` topic — the catalog filter, chips and tag links pick it up. |

---

## What the dev team decided, and why

These weren't in the doc; noting them so they can be overruled.

- **URLs follow the spec doc.** The catalog moved `/explore` → `/courses` and the
  library `/my-courses` → `/my-learning`, which is what the feedback calls them.
  Permanent redirects keep every old link working.
- **Rupees everywhere**, including Razorpay checkout (`INR`) and Indian digit
  grouping (₹1,20,000, not ₹120,000).
- **Membership checkout is wired**, not just priced: `/pricing` opens a Razorpay
  order and the confirmed payment grants a `Membership` for the term. It needs
  live Razorpay keys to exercise.
- **Replays are gated on being signed in**, not on an active membership — there
  are no memberships yet, and gating on one would lock out the very people the
  incentive is for. One helper (`canWatchReplays` in `src/lib/webinars.ts`)
  tightens it when memberships exist.
- **Phone is required** on workshop registration, since the doc calls that form
  the lead-capture point rather than an RSVP.
- **Razorpay is the only gateway** (Hiren's call) — memberships, paid courses and
  paid workshops. Stripe was removed rather than left dual-wired. For workshops
  the lead is recorded *before* the payment sheet opens, so abandoning checkout
  leaves a follow-up in the list without holding a seat; seats and capacity
  count paid registrations only.
- **No auto-rotating carousel** for community wins. The strip is swipeable and
  reader-paced; a timed carousel fights `prefers-reduced-motion` and hides proof
  behind a wait.
