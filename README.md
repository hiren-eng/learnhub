# LearnHub — LMS Platform

All-in-one Learning Management System for course creators (similar to Skool / TagMango / FluentCommunity): courses, a full **community portal** (spaces, posts, chat, leaderboard, member profiles), members, campaigns, certificates, landing pages, analytics and settings.

Built from the spec in [`LearnHub-Developer-Handoff (1).md`](<./LearnHub-Developer-Handoff (1).md>) — read that document for the base architecture, database schema, external-service setup and deployment guide. The community portal is specified in [`FRONTEND.md`](./FRONTEND.md) (feature set modelled on [FluentCommunity](https://fluentcommunity.co/features/)).

> The previous Academ codebase (Next.js 14 client + Express server) is preserved untouched in [`_legacy/`](./_legacy).

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| Styling | CSS Modules + CSS custom properties (no Tailwind) |
| Database | MongoDB (Atlas) via Prisma v6 (see deviation log — v7 dropped MongoDB) |
| Auth | NextAuth v5 — credentials + Google OAuth |
| Charts | Recharts |
| Drag & drop | @hello-pangea/dnd |
| Payments / Email / Realtime | Razorpay · Resend · Pusher (env-wired, activation pending) |

## Getting Started

```bash
# 1. Install dependencies (postinstall runs `prisma generate`)
npm install

# 2. Configure environment
cp .env.example .env   # then fill in real values (see handoff §4 and §6)

# 3. Create the MongoDB indexes (unique constraints for the community models)
npx prisma db push

# 4. Seed the launch structure (staff accounts, taxonomy, plans, spaces)
npm run seed

# 4b. Local development only — adds invented members and placeholder courses so
#     every screen has content. NEVER run this against staging or production.
npm run seed:demo

# 5. Run the dev server
npm run dev            # http://localhost:3000
```

MongoDB uses no migrations — Prisma generates types from `prisma/schema.prisma` and collections are created on first write (handoff §5). Run `npx prisma db push` again whenever you add a `@unique` / `@@unique` / `@@index` to the schema.

### Seeds

| Script | What it creates | Safe on a live database? |
|---|---|---|
| `npm run seed` | Staff accounts (admin + the founders from `content/founders.json`), the shared tag taxonomy, the two membership plans, the community and its five spaces, and one funnel-agnostic pinned welcome post. **No fake members, posts or courses.** | Yes — everything is upserted by a natural key. |
| `npm run seed:demo` | Invented members (Aarav Sharma, Emily Chen, …) and three placeholder courses, plus a full community of demo posts, polls, DMs and points. | **No.** Local development only; refuses to run with `NODE_ENV=production`. |
| `npm run purge:demo` | Deletes everything `seed:demo` created — demo accounts and all their content, plus the three placeholder courses. `-- --dry` shows the counts first. | Yes — it never touches a real account or a course you created. |

Placeholder content is not launch-ready state, so it is no longer part of the
default seed (see `CONTENT-TODO.md`). Courses are created only when
`content/courses.json` exists — copy `content/courses.example.json` and fill it
in with the real course content.

| Account | Email | Password |
|---|---|---|
| Admin | `admin@learnhub.com` | `Admin@12345` |
| Founders (instructors) | see `content/founders.json` | `STAFF_PASSWORD`, defaults to the admin password |
| Demo members (`seed:demo` only) | `<first>.demo@learnhub.com` | `Member@12345` |

Override with `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `STAFF_PASSWORD` / `MEMBER_PASSWORD`.

### Environment notes

- A development `.env` was generated with a random `AUTH_SECRET` and `mongodb://localhost:27017/learnhub`. Point `DATABASE_URL` at your Atlas cluster for real data.
- `NEXT_PUBLIC_SITE_URL` (falling back to `NEXTAUTH_URL`) sets `metadataBase`. Without it, the per-workshop OG images resolve against `localhost` and share previews break — set it in production.
- All `/admin/**` routes, `/community/**`, `/learn` and `/my-learning` are protected by `src/proxy.ts` (Next 16's successor to `middleware.ts`) — you'll be redirected to `/login` until you register at `/register` (requires a reachable MongoDB). To browse the UI without a database, temporarily comment out the `matcher` entries in `src/proxy.ts`.
- **Media uploads** (post images/videos, avatars) are written to `UPLOAD_DIR` (default `./uploads`, git-ignored) by the `local` storage driver and served through `/api/uploads/[...path]`. `STORAGE_DRIVER=local` is the only implemented driver today; `s3` / `r2` share the same interface in `src/lib/storage.ts` and are planned. Make sure the directory is writable on the server (and persisted across deploys).

## Two apps in one

- **Public marketing site** (`/`, `/pricing`, `/webinars`) — where cold traffic lands. The home page pulls its course, workshop and community sections live from the platform, so it can't go stale. Copy lives in one place, `src/lib/site-content.ts`.
- **Workshop landing pages** (`/workshops/[slug]`) — the ad destinations. Deliberately outside the site shell: no nav, no footer, no links out except the register form. Countdown, seats indicator and a per-workshop OG image.
- **Member portal** (`/community/**`, `/courses`, `/my-learning`, `/learn/**`) — for everyone (students, instructors, admins). Top navigation (`StudentNav`) with community search, messages/notification badges, theme toggle and profile menu. `/community` is the **live community for every member** — the old mock admin page under the dashboard group was removed; staff moderate inline (pin, delete, approve members, manage spaces) and configure branding at `/community/settings`. Signed-in students land here from `/`.
- **Creator/admin panel** (`/admin/dashboard`, `/admin/courses`, …) — for ADMIN and INSTRUCTOR roles. Its "Community" link opens the live portal. The **courses module is fully DB-wired**: create a course, then build it in the drag-and-drop builder — chapters, lessons, reordering (including cross-chapter moves), lesson settings and publish state all persist via staff-only APIs (`/api/courses/[id]`, `/api/courses/[id]/chapters`, `/api/courses/[id]/reorder`, `/api/chapters/[id]`, `/api/chapters/[id]/lessons`, `/api/lessons/[id]`); "Preview" opens the live student page. The remaining admin modules (members, campaigns, …) are UI-complete with mock data per the handoff.
- **Student learning frontend** — fully DB-wired:
  - `/courses` — public catalog (search, track and level filters) and `/courses/[slug]` course detail with curriculum preview and enroll
  - `/my-learning` — enrolled courses with live progress and resume
  - `/learn/[courseId]/[lessonId]` — course player: curriculum sidebar with completion state, video (mp4/YouTube/Vimeo), article, quiz (auto-graded), audio and file lessons, mark-complete tracked in `LessonProgress` (awards XP), enrollment auto-completes when the last lesson is done, plus a **lesson discussion** thread under every lesson
  - `POST /api/enroll` (free courses; a paid one is sent to `/api/checkout`) and `POST /api/progress`

**Sign-in is split by audience:** learners use `/login` and land in the community; staff use
`/admin` and land in the creator panel at `/admin/dashboard`. The staff form refuses non-staff
accounts (and signs them straight back out), and `src/proxy.ts` re-checks the role on every
`/admin/**` request, sending learners to `/admin?error=forbidden`.

**Roles:** registration creates STUDENT accounts. Students are blocked from the admin panel (redirected to `/community`); admins/instructors land on `/dashboard`. Create/promote an admin with the seed script:

```bash
npm run seed                                   # admin@learnhub.com / Admin@12345 + taxonomy, plans, spaces
ADMIN_EMAIL=you@example.com npm run seed       # promotes an existing account (e.g. your Google login) to ADMIN instead
```

## Community portal

Specified in [`FRONTEND.md`](./FRONTEND.md); feature set modelled on FluentCommunity. Everything below is DB-wired.

- **Spaces** with privacy levels — `PUBLIC` (anyone reads/joins), `PRIVATE` (listed; join requests need moderator approval; content members-only), `SECRET` (hidden unless a member; staff invite). Spaces have an emoji, colour, description, editable URL slug and an optional *locked* mode (only moderators post — e.g. Announcements).
- **Posts** — title + text, multi-image / video attachments (local upload), **polls** (2–6 options, optional close date, live results), `#hashtags` (clickable, trending widget) and `@mentions` with autosuggest (stored as `@[Name](userId)`, rendered as profile links, notifies the member). Pin, edit, delete; feed filters *Latest · Top · Pinned · My posts · Bookmarked*; cursor "load more".
- **Reactions & comments** — five reaction types (👍 ❤️ 🎉 💡 😂) with a picker, threaded comments (one level of replies), comment likes, mentions inside comments.
- **Bookmarks** — save any post; `/community/bookmarks`.
- **Leaderboard & levels** — week / month / all-time boards backed by `LeaderboardEntry` rows per period; every award is logged in `PointEvent` and added to `User.xp`. Levels 1–9 by all-time XP (50 · 150 · 400 · 900 · 1 800 · 3 500 · 6 500 · 12 000).

  | Event | Points |
  |---|---|
  | Publish a post | +10 |
  | Comment / reply | +5 |
  | Receive a reaction (post author) | +2 (reversed on un-react) |
  | Vote in a poll | +1 |
  | Complete a lesson | +20 (reversed if un-completed) |
  | Complete a course | +100 |

- **Members & profiles** — searchable directory (role filter, sort by newest / points / name), public profiles (cover, headline, bio, links, interests, level progress, stats, posts / comments / courses tabs), editable own profile with unique username.
- **Direct messages & notifications** — 1-to-1 conversations with unread counts; in-app notifications for comments, replies, reactions, mentions, join requests / approvals and new messages; bell + messages badges in the nav. Real-time is **polling** today (`usePolling`: 30 s notifications, 4 s open chat, paused when the tab is hidden) and Pusher-ready — the env keys already exist.
- **Search** — `/community/search?q=` across posts, members, spaces and published courses.
- **Lesson discussions** — every lesson in the player has its own discussion thread (`Post.lessonId`); excluded from the main feed.
- **Moderation & roles** — global `UserRole` (ADMIN / INSTRUCTOR / STUDENT) plus per-space `MODERATOR`; pending-request queue, approve / reject / block; every rule is re-checked server-side (`src/lib/community-access.ts`).
- **Branding & theming** — community name, tagline, description, accent colour (re-tints the member portal), welcome banner, custom sidebar links, editable space slugs; **dark / light mode** via `data-theme` tokens, persisted per browser and following the system preference by default.

## Marketing site, pricing and workshops

Built from `learnhub-platform-feedback.md`; every open content decision it raised
is tracked in [`CONTENT-TODO.md`](./CONTENT-TODO.md).

### Shared tag taxonomy

One vocabulary for Courses, Community and Webinars — not three (`model Topic`).
A topic carries a label, colour and optionally the course it deep-links to, so a
post tagged `#geo` renders the same chip and lands on the same course as a
webinar tagged `geo` or a course that claims the `geo` track.

- Read helpers: `src/lib/topics.ts`; client-safe types and the seed vocabulary:
  `src/lib/topic-types.ts`; the chip itself: `src/components/TopicChips.tsx`.
- Tracks head the course-catalog filter, so **adding a vertical is a row, not a
  code change** — `google-ads` is already seeded with `isActive: false`.
- Staff set a course's track and byline in the builder's *Track & byline* panel;
  the first track selected becomes the primary one and claims the deep link.

### Pages

```
/                       Home — hero, authority strip, both ICPs, then live
                        course / workshop / community sections and the FAQ
/pricing                Two plans, identical access; monthly equivalent beside
                        each total, one highlighted differentiator
/webinars               Scrollable schedule: upcoming, then past sessions whose
                        replays are gated behind a member login
/workshops/[slug]       Standalone ad destination — no nav, countdown, seats
                        indicator, registration form
/workshops/[slug]/og    Generated social preview for that workshop
                        (paid sessions take payment via Razorpay before the
                        seat is granted — see below)
/admin/webinars         Staff: create/edit sessions, export registrations (CSV)
```

Marketing copy lives in **`src/lib/site-content.ts`** — one file, so confirming
wording is never a hunt through JSX. Anything genuinely undecided is `null`
there and the page omits the section rather than inventing a claim.

### Currency

Rupees throughout: `formatCurrency` defaults to `INR` with `en-IN` grouping
(₹1,20,000), `Payment.currency` defaults to `INR`, and Razorpay orders are
created in `INR` (paise on the wire).

### Payments — Razorpay, one gateway

Everything sold here goes through Razorpay: memberships (`/pricing`), paid
courses (`/courses/[slug]`) and paid workshops (`/workshops/[slug]`). Stripe was
removed rather than left dual-wired — two gateways means two reconciliations.

```
POST /api/checkout                   { planId } | { courseId } → Razorpay order
POST /api/checkout/confirm           signed handback → membership / enrolment
POST /api/webinars/[slug]/register   free → seat CONFIRMED · paid → PENDING + order
POST /api/webinars/[slug]/confirm    signed handback → seat
POST /api/webhooks/razorpay          payment.captured · order.paid · payment.failed
```

The payment sheet opens **in place** — no hosted redirect — and nothing is
granted until the money is confirmed server-side. Both confirmation paths carry
the Razorpay order id, which is the idempotency key throughout:

- **Two confirmations, one grant.** The handback is verified against
  `HMAC(order_id|payment_id, key_secret)`, the webhook against the raw body with
  the webhook secret. Whichever lands first grants access; every repeat is a
  no-op. A buyer who closes the tab before the redirect still gets what they
  paid for, because the webhook doesn't need the browser.
- **One order, two possible meanings.** The webhook tries the workshop
  registration first, then the `Payment` row — a seat and a purchase never
  collide, because an order id only ever belongs to one of them.
- **Where the buyer lands is derived, not posted.** `destinationFor()` reads the
  payment row, so a forged body can't route someone into a course they didn't
  buy, and a confirm for another account's order is refused with a 403.
- **The workshop lead is saved before the money.** Someone who abandons checkout
  stays in the list as `status: PENDING` — worth a follow-up call — but holds no
  seat. `Webinar.registrationsCount`, the seats indicator and the capacity check
  all count confirmed seats only; the admin list and CSV show unpaid leads
  separately.
- **No SDK** — `src/lib/razorpay.ts` is two REST calls and two HMAC checks;
  `src/lib/razorpay-client.ts` loads the checkout script on demand, so a page
  that sells nothing never loads it. Amounts go to Razorpay in paise; rupees
  only ever appear at the edges.
- Env: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.
  Unconfigured, checkout answers 503 with an honest message and a paid workshop
  still records the lead — it never enrols someone for free.

Webhook setup: add `<site>/api/webhooks/razorpay` in the Razorpay dashboard,
subscribe to `payment.captured`, `order.paid` and `payment.failed`, and put the
signing secret in `RAZORPAY_WEBHOOK_SECRET`.

### Badges

Course-completion badges on the community profile are **derived** from
`Enrollment.status = COMPLETED` (`src/lib/badges.ts`) — the same completion the
leaderboard already scores. No second source of truth, and unwinding a completion
removes the badge.

### Routes

```
/community                           Home feed (composer, filters, right rail)
/community/space/[slug]              Space feed · members · about · join / requests
/community/post/[postId]             Post detail with full comment thread
/community/members                   Member directory
/community/members/[userId]          Public profile
/community/profile                   Edit my profile
/community/leaderboard               Week / month / all-time
/community/messages[/id]             Conversations and chat
/community/notifications             Notification centre
/community/bookmarks                 Saved posts
/community/search?q=                 Global search
/community/settings                  (staff) Branding · Spaces · Requests · Links
/learn/[courseId]/[lessonId]         + Discussion section
```

### API

All community routes live under `/api/community/*`, require a session and return JSON (Zod-validated bodies):

| Area | Routes |
|---|---|
| Posts | `GET/POST /posts` · `GET/PATCH/DELETE /posts/[id]` · `POST /posts/[id]/react` · `POST /posts/[id]/bookmark` · `GET/POST /posts/[id]/comments` |
| Comments & polls | `PATCH/DELETE /comments/[id]` · `POST /comments/[id]/like` · `POST /polls/[id]/vote` |
| Spaces | `GET/POST /spaces` · `GET/PATCH/DELETE /spaces/[id]` · `POST /spaces/[id]/join` · `GET/PATCH /spaces/[id]/members` |
| People | `GET /members` (also mention autosuggest) · `GET/PATCH /profile` · `GET /leaderboard?period=` |
| Messaging | `GET/POST /conversations` · `GET/POST /conversations/[id]/messages` |
| Notifications | `GET /notifications` · `POST /notifications/read` |
| Misc | `GET /search?q=` · `GET/PATCH /settings` (staff) · `POST /upload` (multipart) · `GET /api/uploads/[...path]` (serves local uploads) |

Server-side read helpers: `src/lib/community.ts`; permissions: `src/lib/community-access.ts`; points: `src/lib/gamification.ts`; shared DTO types: `src/lib/community-types.ts`.

## What's implemented

- **Full design system** — tokens in `src/app/globals.css`, 9 UI primitives in `src/components/ui/`.
- **Auth** — register (`/api/auth/register`), credentials + Google login, JWT sessions, route-protection middleware, live session in the sidebar with sign-out (roadmap items "Auth middleware" and "Real user session in Sidebar" from handoff §17 are done).
- **Password reset** (handoff §17 roadmap item) — `/forgot-password` + `/reset-password` pages with token-based API routes; emails go out via Resend when `RESEND_API_KEY` is configured, otherwise the reset link is printed to the server log (`pm2 logs learnhub`).
- **All 10 modules** — dashboard, courses (list / create / builder with drag-and-drop), members, community (the live member portal above), campaigns (list / wizard), certificates, landing pages, analytics, settings (6 tabs).
- **Wired APIs** — auth (`register`, `forgot/reset-password`), the full course-authoring suite (courses/chapters/lessons CRUD + reorder, all guarded by the ADMIN/INSTRUCTOR role check from handoff §17), the student APIs (`enroll`, `progress`) and the complete community API (`/api/community/*`, see above). Remaining creator-panel screens (members, campaigns, certificates, landing pages, analytics, settings) are UI-complete with mock data per handoff §14/§17.

## Deviation log

Differences from the handoff document, all deliberate:

1. **Prisma pinned to v6.19 instead of the handoff's v7** — Prisma 7 removed MongoDB support entirely (no `@prisma/adapter-mongodb` exists; the v7 client refuses to construct without a driver adapter). This is a bug in the handoff spec. Prisma's own upgrade guide says MongoDB projects must stay on 6.x. Consequently `prisma/schema.prisma` carries `url = env("DATABASE_URL")` in the datasource block (v6 style), and `prisma.config.ts` uses a non-null assertion to satisfy v6 types. When Prisma restores MongoDB support, bump the two packages and drop the datasource `url`.
2. **`src/proxy.ts` instead of `src/middleware.ts`** — Next.js 16 deprecated the `middleware` file convention in favor of `proxy`; same code, new filename.
3. Added `src/app/api/auth/[...nextauth]/route.ts` — required by NextAuth v5 but missing from the handoff's file tree.
4. Added `postinstall: prisma generate` to `package.json` — the handoff's deploy checklist assumes it exists.
5. Added `src/types/next-auth.d.ts` so the handoff's `session.user.id` assignment type-checks under strict TS; the two `as any` casts in `lib/auth.ts` were replaced with typed casts because the handoff's own eslint config rejects `any`.
6. Sidebar shows the real session user with a sign-out button (handoff roadmap high-priority item).
7. `src/lib/utils.ts` implemented (referenced in the file tree but no source provided): `cn`, `slugify`, `formatCurrency`, `formatNumber`, `formatDate`, `initials`.
8. lucide-react no longer ships brand icons, so the Google-integration card in Settings uses `KeyRound` instead of `Chrome`.
9. **Recharts pinned to 2.15.4 instead of the 3.x line** — under Next 16 (Turbopack) + React 19.2,
   Recharts 3.8/3.9 mounts its containers but never draws the data series: charts render axes and
   grid with the series collapsed to a zero-width sliver, with no console error. 2.15.4 renders
   correctly with the same JSX. Revisit when Recharts 3 fixes this; the chart code itself is
   version-agnostic (see `src/app/admin/(panel)/chartTheme.ts`).
10. **`allowedDevOrigins: ["127.0.0.1"]` in `next.config.ts`** — dev-only. Without it Next blocks
   cross-origin dev/HMR requests, so loading the dev server on `127.0.0.1` serves HTML that never
   hydrates (client JS silently dead). Useful when you need a second cookie jar alongside
   `localhost` for testing two accounts at once.
11. **`Room` renamed to `Space`** (`@@map("spaces")`) and the community schema extended per FRONTEND.md §6: `SpaceMember`, `Reaction`, `CommentLike`, `Bookmark`, `Poll` / `PollOption` / `PollVote`, `Conversation` / `ConversationParticipant` / `Message`, `PointEvent`; `Post` gained `spaceId`, `lessonId`, `title`, `mediaUrls`, `hashtags`, `mentionIds`, `reactionsCount`, `commentsCount`; `Comment` gained `parentId` (threads) and `likesCount`; `Notification` gained `type` and `actorId`; `User` gained profile fields (`username`, `headline`, `location`, `website`, `coverColor`, `interests`, `lastSeenAt`). Requires `npx prisma db push` for the new unique indexes.
12. **`/community` moved from the admin route group to the member shell** — the handoff's admin-only mock feed was removed; the community is for every member, so it lives in the member shell and is only session-protected. Learners who reach an `/admin/**` URL are redirected to `/admin?error=forbidden`.
13. **Uploads are stored outside `public/`** (`UPLOAD_DIR`, default `./uploads`) and served via `/api/uploads/[...path]` — Next.js only serves `public/` assets that existed at build time, so runtime uploads there would 404 in production.
14. **Points & levels** are implemented with an append-only `PointEvent` log plus per-period `LeaderboardEntry` rows (`all_time`, `month:YYYY-MM`, `week:YYYY-Www`) maintained on write, instead of a scheduled aggregation job — no cron needed and reversals (un-react, un-complete) are exact.
15. **The creator panel moved from the route root to `/admin/**`** — `src/app/(dashboard)/` is now
   `src/app/admin/(panel)/`, so every panel route is namespaced (`/admin/dashboard`,
   `/admin/courses`, …) and `/admin` itself is a separate staff sign-in page. Learners keep `/login`.
   The old bare panel paths (`/dashboard`, `/members`, …) now 404 by design — `/courses` is
   the public catalog, not the panel.
16. **`/explore` → `/courses` and `/my-courses` → `/my-learning`** — the product
   spec names these routes, and this platform teaches SEO, so its own URLs should
   match. `next.config.ts` carries permanent redirects from the old paths.
17. **`/` is the marketing home for everyone**, signed in or not. It used to
   redirect signed-in users straight to `/community`; staff still land on
   `/admin/dashboard` after signing in at `/admin`, and members reach the
   community from the nav. Cold ad traffic is the page's whole purpose, and the
   people running the ads need to be able to look at it.
18. **The default seed creates no courses, members or posts.** Placeholder
   content isn't launch-ready state (feedback §1, §3), so the demo dataset moved
   to `npm run seed:demo` and `npm run purge:demo` clears it from a database that
   already has it. The admin course list no longer falls back to mock courses
   either.
19. **Course-completion badges are derived, not stored** — see the Badges note
   above.
20. **Razorpay replaced Stripe outright** (Hiren's call). The platform sells only
   in rupees to an Indian audience, so one domestic gateway beats two
   reconciliations. `src/lib/stripe.ts`, `/api/webhooks/stripe` and both `stripe`
   packages are gone; `Payment.stripeSessionId` / `stripePaymentId` became
   `razorpayOrderId` / `razorpayPaymentId`, and `Membership.stripeId` became
   `razorpayOrderId` (no rows existed, so nothing was migrated). Checkout no
   longer redirects to a hosted page — the sheet opens in place, and access is
   granted on a verified handback or the webhook, whichever lands first.
21. **A paid workshop seat is not a `Payment` row.** `Payment.userId` is
   required and the workshop funnel is deliberately account-free — cold ad
   traffic buys a seat without signing up — so the order lives on
   `WebinarRegistration` itself. Revenue reporting that sums `Payment` should
   add confirmed registrations, or the model needs an optional user.

## What to build next

Phase 1 (community core) and Phase 4 (creator-panel wiring) are complete — every admin module now
reads and writes real data. What's left:

- **Payments & media:** Razorpay is wired end to end for memberships, courses and paid
  workshops (`/api/checkout` + `/api/checkout/confirm` + `/api/webhooks/razorpay`, idempotent
  fulfilment) but needs live keys to exercise; video hosting (Mux / Cloudflare Stream) is still
  unimplemented, and lessons take plain URLs.
- **Phase 2 — Real-time & email:** Pusher events for notifications / chat (replace `usePolling`),
  Resend email digests of unread notifications, a GIF picker, S3 / Cloudflare R2 storage drivers,
  group chats. The mailer (`src/lib/mailer.ts`) and the polling hooks are already shaped for this.
- **Phase 3 — Guest mode & growth:** public read-only community for `PUBLIC` privacy, invite links,
  richer welcome flows, a moderation reports queue, member badges.
- **Smaller gaps left deliberately honest rather than faked:**
  - Campaign *audience* isn't persisted — it's chosen in the wizard and resolved at send time,
    because `Campaign` has no audience column. Add one to let a scheduled send remember its target.
  - Only the EMAIL channel actually dispatches; WhatsApp and Push are recorded but not delivered.
  - Certificates are print-to-PDF (`window.print()`), not server-generated files.
  - Landing pages have no traffic tracking, so the list shows block count and last-updated rather
    than invented view/conversion figures.
  - Settings' **Security** and **Billing** tabs render "not set up yet" panels; analytics has no
    geography panel because nothing stores a member's country.
