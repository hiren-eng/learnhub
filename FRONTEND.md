# LearnHub Community — Frontend Specification

> Feature reference: [FluentCommunity → Features](https://fluentcommunity.co/features/).
> This document adapts that feature set to LearnHub's existing Next.js 16 / Prisma / MongoDB monolith
> (see `LearnHub-Developer-Handoff (1).md` for the base architecture). It is the single source of truth
> for the **member-facing community portal** and the LMS touch-points it adds (lesson discussions,
> gamified progress, member directory).

Status legend used throughout: ✅ built · 🟡 partial / MVP · ⏳ roadmap

---

## 1. Product goal

Turn LearnHub from "a catalog + course player" into a **community-first learning platform** in the
style of FluentCommunity / Skool: one portal where members post, discuss lessons, message each other,
earn points, and where admins moderate — all inside the same app, same design system, same login.

Two shells continue to exist:

| Shell | Who | Routes | Layout |
|---|---|---|---|
| **Member portal** | everyone (students, instructors, admins) | `/community/**`, `/explore`, `/my-courses`, `/learn/**` | Top nav (`StudentNav`) + community sidebar |
| **Creator panel** | ADMIN / INSTRUCTOR | `/admin/dashboard`, `/admin/courses`, `/admin/members`, … | Left sidebar (`Sidebar`) |

The old mock page at `(dashboard)/community` is **removed**; the creator-panel "Community" link now
opens the live portal, where staff get inline moderation controls plus `/community/settings`.

---

## 2. Feature inventory (mapped to FluentCommunity)

### 2.1 Core social

| FluentCommunity feature | LearnHub implementation | Status |
|---|---|---|
| Community Dashboard | `/community` home feed with composer, filters, right rail (about, leaderboard, trending tags) | ✅ |
| Spaces | `Space` model (renamed from `Room`): emoji, colour, slug, privacy, locked-posting; `/community/space/[slug]`; create/edit by staff | ✅ |
| Activity Feeds | Cursor-paginated feed; filters *Latest · Top · Pinned · Mine · Bookmarked*; per-space feeds; hashtag feeds | ✅ |
| Member Profiles | `/community/members/[userId]` — cover, avatar, headline, bio, links, interests, level & XP, stats, posts/comments tabs; own profile editable at `/community/profile` | ✅ |
| Posts | Text + title, multi-image / video attachments, polls, hashtags, mentions; pin, edit, delete | ✅ |
| Direct Messaging / Chats | 1-to-1 conversations, unread badges, 4 s polling (Pusher-ready) | 🟡 (group chats ⏳) |
| Comments & Reactions | Threaded comments (1 level of replies), comment likes, 5 reaction types on posts with picker | ✅ |

### 2.2 Engagement & gamification

| Feature | Implementation | Status |
|---|---|---|
| Leaderboard | Points from posts/comments/reactions/lesson & course completion; *week · month · all-time* boards (`LeaderboardEntry` per period); levels 1–9 | ✅ |
| Mentions | `@` autosuggest in composer & comments (`/api/community/members?q=`), stored as `@[Name](userId)`, rendered as profile links, notifies mentioned user | ✅ |
| Hashtags | `#tag` parsed on save → `Post.hashtags`; clickable; "Trending" widget (last 30 days) ; `/community?tag=` feed | ✅ |

### 2.3 Community management

| Feature | Implementation | Status |
|---|---|---|
| Search | `/community/search?q=` across posts, members, spaces, courses; nav search box | ✅ |
| Privacy levels | Space privacy `PUBLIC` (anyone reads/joins) · `PRIVATE` (listed, join requires approval, content members-only) · `SECRET` (hidden unless member; staff invite) ; community-level privacy field reserved | 🟡 (community-level guest mode ⏳) |
| Polls & Surveys | Poll attached to a post: 2–6 options, optional close date, single choice, live results | ✅ |
| User approval system | Pending join requests queue per private space; approve / reject / block; blocked users cannot post or comment | ✅ |
| Role manager | Global `UserRole` (ADMIN / INSTRUCTOR / STUDENT) + per-space `MODERATOR`; moderators pin/delete posts and manage members in their space | ✅ |
| Directory | `/community/members` — search, filter by role, sort by newest / points / name; course directory = `/explore` | ✅ |
| Email digest | Resend-based daily/weekly digest of unread notifications | ⏳ |
| Activity filtering | Feed filter chips + space/tag scoping + "Lesson discussions" excluded from the main feed | ✅ |

### 2.4 Course / LMS

| Feature | Implementation | Status |
|---|---|---|
| Course builder, lessons & modules | Existing drag-and-drop builder (unchanged) | ✅ |
| Lesson discussions | Discussion panel under every lesson in `/learn/[courseId]/[lessonId]` — posts scoped by `Post.lessonId`, same PostCard/comment components | ✅ |
| Student management | Creator panel `/members` (mock) — DB wiring | ⏳ |
| Progress tracking | Existing `LessonProgress`; now also awards XP (20 / lesson, 100 / course) shown on profile & leaderboard | ✅ |

### 2.5 Content & media

| Feature | Implementation | Status |
|---|---|---|
| Media upload | `POST /api/community/upload` (multipart) → local disk driver, served by `/api/uploads/[...path]`; images ≤ 10 MB, video mp4/webm ≤ 50 MB | ✅ |
| GIF support | Animated GIF upload works via image upload; Tenor/Giphy picker | 🟡 (picker ⏳) |
| Bookmarks | Toggle on any post; `/community/bookmarks` | ✅ |
| Media storage options | `StorageDriver` interface — `local` implemented; `s3` / `r2` adapters are a drop-in (`STORAGE_DRIVER` env) | 🟡 |

### 2.6 Notifications

| Feature | Implementation | Status |
|---|---|---|
| Real-time notifications | In-app notifications (comment, reply, reaction, mention, join approved, new message); bell with unread count polled every 30 s; `/community/notifications` | 🟡 (Pusher push ⏳) |

### 2.7 Customization & branding

| Feature | Implementation | Status |
|---|---|---|
| Branding customization | `/community/settings` — community name, tagline, description, accent colour, welcome message | ✅ |
| Custom sidebar links | JSON list of `{label,url,icon}` rendered under "Links" in the community sidebar | ✅ |
| Custom URL slugs | Editable slug per space (`/community/space/[slug]`) | ✅ |
| Welcome messages | Dismissible welcome banner on first visit + welcome notification | ✅ |
| Dark / light mode | Token-based theme (`data-theme` on `<html>`), toggle in nav, persisted in `localStorage`, follows system by default | ✅ |
| One-click migration | n/a (WordPress-specific) | — |

---

## 3. Information architecture

```
/community                          Home feed
/community/space/[slug]             Space feed + about + members + join
/community/post/[postId]            Post detail with full comment thread
/community/members                  Member directory
/community/members/[userId]         Public profile
/community/profile                  Edit my profile
/community/leaderboard              Week / month / all-time boards
/community/messages                 Conversation list (+ "new message" search)
/community/messages/[conversationId] Chat view
/community/notifications            Notification centre
/community/bookmarks                Saved posts
/community/search?q=                Global search
/community/settings                 (staff) Branding · Spaces · Pending requests · Links

/learn/[courseId]/[lessonId]        + "Discussion" section (lesson-scoped posts)
```

All `/community/**` routes require a session (enforced in `src/proxy.ts`). They are **not** admin-only:
the community portal is for every member.

**Two separate front doors** (see `src/proxy.ts`):

| Door | Path | Who | Lands on |
|---|---|---|---|
| Member sign-in | `/login` | anyone | `/community` (or the requested member page) |
| Staff sign-in | `/admin` | ADMIN · INSTRUCTOR | `/admin/dashboard` |

The creator panel lives entirely under `/admin/**` (`/admin/dashboard`, `/admin/courses`,
`/admin/members`, `/admin/campaigns`, `/admin/certificates`, `/admin/landing-pages`,
`/admin/analytics`, `/admin/settings`). A signed-in learner who reaches an `/admin/**` URL is sent
to `/admin?error=forbidden`, which explains the refusal rather than bouncing them somewhere
unrelated. The staff form additionally re-checks the role after sign-in and signs the account back
out if it isn't staff, so a learner's password can never open the panel.

### Navigation

`StudentNav` (top bar, all member routes):

- Left: logo · **Community** · **Courses** (`/explore`) · **My Learning** (`/my-courses`)
- Right: search box (→ `/community/search`) · messages icon with unread badge · notification bell with
  unread badge & dropdown (last 8) · theme toggle · avatar menu (My profile, Edit profile, Bookmarks,
  Creator panel → `/admin/dashboard` [staff only], Sign out)

`CommunitySidebar` (left column on `/community/**`, sticky, collapses to a horizontal scroller < 900 px):

- Home · Members · Leaderboard · Messages · Bookmarks
- **Spaces** — list with emoji, name, unread/pending badges; lock icon for private; "+ New space" (staff)
- **Links** — custom sidebar links
- Footer: member count · "Powered by LearnHub"

---

## 4. Page specifications

### 4.1 Home feed — `/community`

- **Welcome banner** (first visit; dismiss stored in `localStorage:lh.welcome.dismissed`) showing
  `Community.welcomeMessage`.
- **Composer** card (see §5.1). Space selector defaults to the last used space (localStorage) or *General*.
- **Filter chips**: Latest (default) · Top (reactions + comments, last 30 days) · Pinned · My posts · Bookmarked.
  Active hashtag shows as a removable chip.
- **Feed**: `PostCard` list, 15 per page, "Load more" button (cursor = last `createdAt`). Pinned posts float
  to the top only on *Latest* within a single space.
- **Right rail** (hidden < 1100 px): `AboutCard` (name, tagline, member count, post count, online = seen
  in last 10 min) · `LeaderboardWidget` (top 5 this week, link to full board) · `TrendingTags` (top 8).
- Empty state: illustration + "Be the first to post".

### 4.2 Space — `/community/space/[slug]`

- Header banner tinted with the space colour, big emoji, name, privacy badge, description, member count,
  `Join` / `Request to join` / `Pending…` / `Leave` button; staff: `Edit space`, `Manage members`.
- PRIVATE/SECRET spaces show a locked placeholder to non-members (no composer, no posts).
- Locked spaces (`isLocked`) show the composer only to staff/moderators ("Only moderators can post here").
- Tabs: **Posts** · **Members** (avatars, role chips, moderator actions) · **About**.
- Staff "Pending requests" panel with approve / reject.

### 4.3 Post detail — `/community/post/[postId]`

- Full `PostCard` (no truncation) + `CommentThread` expanded, comment composer focused on `#comment` hash.
- Breadcrumb back to space / home.
- 404 page for missing or hidden (secret-space) posts.

### 4.4 Members — `/community/members`

- Search input (name, headline), role filter, sort (Newest · Points · Name).
- `MemberCard` grid: avatar, name, role badge, level chip, headline, XP, "Message" button, joined date.
- Pagination (24 per page, `?page=`).

### 4.5 Profile — `/community/members/[userId]`

- Cover strip (colour from `coverColor`), avatar XL, name, role + level, headline, location, website,
  joined date, `Message` (others) / `Edit profile` (self).
- Stats row: Points · Posts · Comments · Courses completed.
- Level progress bar (XP to next level).
- Tabs: Posts · Comments · Courses (enrolled with progress).

### 4.6 Edit profile — `/community/profile`

Form: avatar URL (upload button reuses upload API), name, username (a–z0–9-_ · 3–24 chars · unique),
headline, bio, location, website, interests (tag input), cover colour picker (6 presets). Saves via
`PATCH /api/community/profile`.

### 4.7 Leaderboard — `/community/leaderboard`

- Tabs: **This week** · **This month** · **All time**.
- Podium for top 3, table for 4–50: rank, avatar, name, level, points.
- "Your rank" sticky row when the viewer is outside the visible list.
- Sidebar card explaining how points are earned (see §7).

### 4.8 Messages — `/community/messages[/id]`

- Two-pane layout (list ≥ 900 px, stacked below): conversations sorted by `lastMessageAt`, unread bold
  + count; "New message" opens member search.
- Chat pane: messages grouped by day, own messages right-aligned, textarea (Enter = send, Shift+Enter =
  newline), auto-scroll, polling every 4 s while the tab is visible, mark-read on open.
- Starting a conversation with a user reuses an existing 1-to-1 thread.

### 4.9 Notifications — `/community/notifications`

- List with actor avatar, text, relative time, unread dot; click → `link` and marks read.
- "Mark all as read". Empty state.
- Bell dropdown in the nav shows the last 8 and the same actions.

### 4.10 Bookmarks · Search

- Bookmarks: `PostCard` list, newest first.
- Search: query echo, result groups **Posts** (content match, highlight) · **Members** · **Spaces** ·
  **Courses** with counts; each group links to its full page.

### 4.11 Community settings (staff) — `/community/settings`

Tabs: **Branding** (name, tagline, description, accent colour, welcome message) · **Spaces** (table:
reorder, edit, delete, create) · **Requests** (pending private-space joins across all spaces) ·
**Links** (custom sidebar links editor).

### 4.12 Lesson discussion (inside the course player)

Below the lesson content: "Discussion (n)" heading, mini composer (text only + mention), list of
lesson posts with comments collapsed. Posting awards the usual points. Excluded from `/community` feed.

---

## 5. Component library additions (`src/components/community/`)

| Component | Type | Notes |
|---|---|---|
| `CommunitySidebar` | client | receives spaces + links + counts from the layout (server) |
| `PostComposer` | client | space select, `MentionTextarea`, attachments (upload with progress), poll builder, title toggle, submit |
| `MentionTextarea` | client | textarea + floating `@` suggestion list (keyboard navigable) |
| `PostCard` | client | header, `RichText`, `MediaGrid`, `PollWidget`, actions (`ReactionButton`, comments, bookmark, share, more-menu) |
| `RichText` | shared | renders mentions → links, hashtags → links, URLs → anchors, preserves line breaks |
| `MediaGrid` | shared | 1–4+ images grid with lightbox-lite (click to open), `<video controls>` for video |
| `PollWidget` | client | options with % bars, vote / change vote, closed state |
| `ReactionButton` + `ReactionPicker` | client | hover/tap picker with 👍 ❤️ 🎉 💡 😂; shows top 3 types + total |
| `CommentThread` | client | top-level comments + replies, like, reply, delete, mention support |
| `LeaderboardWidget`, `TrendingTags`, `AboutCard` | server | right-rail widgets |
| `MemberCard`, `LevelBadge`, `RoleBadge` | shared | |
| `NotificationBell`, `MessagesIcon` | client | polling badges + dropdown |
| `ThemeToggle` | client | sun/moon; writes `data-theme` |
| `WelcomeBanner`, `EmptyState`, `TimeAgo` | shared | |
| `SpaceForm` | client | modal for create/edit (name, slug auto, emoji, colour, description, privacy, locked) |

All components use CSS Modules with the existing tokens (`--color-*`, `--space-*`, `--radius-*`) —
no new dependency, no Tailwind.

---

## 6. Data model changes (Prisma)

- `Community` + `tagline`, `primaryColor`, `welcomeMessage`, `sidebarLinks Json?`, `privacy`.
- `Room` → **`Space`** (`@@map("spaces")`) + `slug @unique`, `emoji`, `color`, `privacy`, `members SpaceMember[]`.
- **`SpaceMember`** `{ spaceId, userId, role MEMBER|MODERATOR, status PENDING|APPROVED|BLOCKED }` `@@unique([spaceId,userId])`.
- `Post` + `spaceId` (was `roomId`), `lessonId?`, `title?`, `mediaUrls String[]`, `hashtags String[]`,
  `reactionsCount`, `commentsCount`, `poll Poll?`, `reactions`, `bookmarks`.
- `Comment` + `parentId?` (self-relation), `likesCount`, `likes CommentLike[]`.
- **`Reaction`** `{ userId, postId, type }` unique per user/post · **`CommentLike`** · **`Bookmark`**.
- **`Poll`** `{ postId @unique, question, closesAt? }` · **`PollOption`** · **`PollVote`** (unique per poll/user).
- **`Conversation`**, **`ConversationParticipant`** (`lastReadAt`), **`Message`**.
- `Notification` + `type NotificationType`, `actorId?`.
- **`PointEvent`** `{ userId, points, reason, refId? }` — audit trail feeding `User.xp` and `LeaderboardEntry`.
- `User` + `username?`, `headline?`, `location?`, `website?`, `coverColor?`, `interests String[]`, `lastSeenAt?`.

MongoDB has no migrations: run `npx prisma db push` once to create the new unique indexes.

---

## 7. Gamification rules

| Event | Points | Recipient |
|---|---|---|
| Publish a post | +10 | author |
| Comment / reply | +5 | author |
| Receive a reaction | +2 | post author (removed on un-react) |
| Vote in a poll | +1 | voter |
| Complete a lesson | +20 | learner (removed if un-completed) |
| Complete a course | +100 | learner |

Points are written to `PointEvent`, added to `User.xp` (all-time) and upserted into `LeaderboardEntry`
for periods `all_time`, `month:YYYY-MM`, `week:YYYY-Www` (ISO week).

Levels (by all-time XP): L1 0 · L2 50 · L3 150 · L4 400 · L5 900 · L6 1 800 · L7 3 500 · L8 6 500 · L9 12 000.

---

## 8. Permissions matrix

| Action | Guest | Member | Space moderator | Instructor | Admin |
|---|---|---|---|---|---|
| View public space | ✗ (login) | ✓ | ✓ | ✓ | ✓ |
| View private/secret content | ✗ | members only | ✓ (own space) | ✓ | ✓ |
| Post / comment / react | ✗ | ✓ (not blocked; not in locked space) | ✓ | ✓ | ✓ |
| Edit / delete own content | ✗ | ✓ | ✓ | ✓ | ✓ |
| Pin / delete any post | ✗ | ✗ | ✓ (own space) | ✓ | ✓ |
| Approve / block members | ✗ | ✗ | ✓ (own space) | ✓ | ✓ |
| Create / edit spaces | ✗ | ✗ | ✗ | ✓ | ✓ |
| Community settings | ✗ | ✗ | ✗ | ✓ | ✓ |

Server helpers: `canViewSpace`, `canPostInSpace`, `canModerate(space)`, `isStaff(role)` in
`src/lib/community-access.ts`. Every API route re-checks on the server; the UI only hides controls.

---

## 9. API contract (`/api/community/*`)

| Method & path | Body / query | Notes |
|---|---|---|
| `GET /posts` | `spaceId, tag, filter, lessonId, cursor, take` | returns `{ posts: PostDTO[], nextCursor }` |
| `POST /posts` | `{ spaceId?, lessonId?, title?, content, mediaUrls?, poll? }` | awards +10 |
| `PATCH /posts/[id]` | `{ title?, content?, isPinned? }` | owner / moderator |
| `DELETE /posts/[id]` | — | owner / moderator |
| `POST /posts/[id]/react` | `{ type }` | toggles (same type → remove) |
| `POST /posts/[id]/bookmark` | — | toggle |
| `GET/POST /posts/[id]/comments` | `{ content, parentId? }` | +5, notifies author / parent |
| `PATCH/DELETE /comments/[id]` · `POST /comments/[id]/like` | | |
| `POST /polls/[id]/vote` | `{ optionId }` | +1 first time |
| `GET/POST /spaces` · `GET/PATCH/DELETE /spaces/[id]` | | staff for writes |
| `POST /spaces/[id]/join` | `{ action: join|leave }` | private → PENDING |
| `GET/PATCH /spaces/[id]/members` | `{ userId, status?, role? }` | moderator |
| `GET /members` | `q, role, sort, page` | also mention autosuggest (`take=6`) |
| `GET/PATCH /profile` | profile fields | self |
| `GET/POST /conversations` | `{ userId }` | find-or-create 1-to-1 |
| `GET/POST /conversations/[id]/messages` | `{ content }` · `?after=` | marks read |
| `GET /notifications` · `POST /notifications/read` | `{ ids? }` (all if omitted) | |
| `GET /leaderboard` | `period=week|month|all` | |
| `GET /search` | `q` | grouped results |
| `GET/PATCH /settings` | branding + links | staff |
| `POST /upload` | multipart `file` | `{ url, type }` |
| `GET /api/uploads/[...path]` | | streams local uploads |

`PostDTO` (shared client/server type in `src/lib/community-types.ts`):

```ts
{
  id, title, content, mediaUrls, hashtags, isPinned, createdAt,
  author: { id, name, image, role, xp, level, username },
  space: { id, name, slug, emoji, color } | null,
  lessonId, reactionsCount, commentsCount,
  reactions: { type, count }[], viewerReaction: ReactionType | null,
  viewerBookmarked: boolean,
  poll: { id, question, closesAt, totalVotes, viewerOptionId, options: { id, text, votes }[] } | null,
  canEdit: boolean, canModerate: boolean
}
```

---

## 10. Media storage

`src/lib/storage.ts` exposes `saveUpload(file) → { url, type }` behind a `StorageDriver`.
`local` writes to `UPLOAD_DIR` (default `./uploads`, outside `public/` because Next only serves files
that existed at build time) and returns `/api/uploads/<yyyy>/<mm>/<id>.<ext>`. `s3` / `r2` drivers use
the same interface (`STORAGE_DRIVER=s3|r2`, bucket + credentials env) — ⏳.

---

## 11. Real-time strategy

MVP uses **polling** (`usePolling(fn, ms)` hook, paused when `document.hidden`): notifications 30 s,
conversation list 10 s, open conversation 4 s. The server functions are already event-shaped
(`notify()`, `sendMessage()`), so adding Pusher = trigger a channel event inside those functions and
subscribe in `NotificationBell` / `ChatView` (env keys already exist in `.env`).

---

## 12. Theming & branding

- Tokens live in `src/app/globals.css`. A `[data-theme="dark"]` block overrides surfaces, borders,
  text, and status backgrounds; brand orange stays.
- An inline script in the root layout applies the stored theme before first paint (no flash);
  default follows `prefers-color-scheme`.
- `Community.primaryColor` overrides `--color-primary` / `--color-primary-dark` inside the member
  portal via an inline style on the community layout wrapper.

---

## 13. Responsive, accessibility, performance

- Breakpoints: ≥ 1100 px three columns · 900–1100 two columns (right rail hidden) · < 900 single column
  with sidebar as horizontal chip scroller · < 640 compact nav (icons only).
- All interactive elements are real `<button>`/`<a>`; pickers and menus are keyboard reachable; images
  have alt text; colour contrast ≥ 4.5:1 in both themes; `prefers-reduced-motion` disables transitions.
- Server components fetch data; client components only for interactivity. Feed queries select only
  needed fields, paginate by cursor, and batch-load reactions/bookmarks/votes per page (no N+1).
- No new runtime dependency is required for Phase 1.

---

## 14. Delivery phases

| Phase | Scope | Status |
|---|---|---|
| **1 — Community core** | schema, feed, spaces, posts, comments, reactions, bookmarks, polls, mentions, hashtags, members, profiles, leaderboard, notifications (polling), DMs (polling), search, settings, lesson discussions, dark mode, local uploads, seed data | ✅ this build |
| 2 — Real-time & email | Pusher events, email digests (Resend), GIF picker (Tenor), S3/R2 driver, group chats | ⏳ |
| 3 — Guest mode & growth | public read-only community, invite links, welcome flows, moderation reports queue, member badges | ⏳ |
| 4 — Creator-panel wiring | real `/members` student management, community analytics, campaign audiences from spaces | ⏳ |
