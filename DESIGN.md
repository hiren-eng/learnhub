# LearnHub design system — "Reading room"

The community is a place people **read**. Chrome stays quiet; prose carries the page.
Tokens live in `src/app/globals.css`. This document is the law every component follows —
if a rule here and a component disagree, the component is wrong.

---

## 1. The one-accent rule

Rust (`--color-primary` → `--brand-rust`, `#D2531F`, the same in light and dark) is spent **only** on:

- primary buttons
- the active navigation item / active tab underline
- focus rings
- links inside prose (post bodies, comments), including mentions and hashtags

It must **never** appear on: badges, counts, XP figures, rank chips, level chips, icons,
section headings, stat tiles, or decorative fills. An accent used everywhere signals nothing.
When something needs to stand out and isn't one of the four cases above, use **weight or
size**, not colour.

## 2. Three type roles (plus one brand face)

| Role | Token | Used for |
|---|---|---|
| **Content** | `--font-serif` (Literata) | post bodies, post titles, comments, page headings, article lesson text, empty-state headlines |
| **Interface** | `--font-sans` (Inter) | nav, buttons, form labels, inputs, menus, tabs |
| **Data** | `--font-mono` (IBM Plex Mono) | timestamps, counts, ranks, XP, member/post totals, eyebrow labels |
| **Display** | `--font-display` (Archivo Black) | public-page headlines only — see §9 |

Prose blocks use exactly:

```css
font-family: var(--font-serif);
font-size: var(--prose-size);      /* 17px */
line-height: var(--prose-line);    /* 1.62 */
max-width: var(--prose-measure);   /* 66ch — never let a line run wider */
```

**Eyebrow labels** (section headings, datelines, group headers) use:

```css
font-family: var(--font-mono);
font-size: var(--eyebrow-size);          /* 11px */
letter-spacing: var(--eyebrow-tracking); /* 0.09em */
text-transform: uppercase;
color: var(--color-text-muted);
```

Numerals that sit in a column (ranks, counts) add `font-variant-numeric: tabular-nums`.

## 3. Surfaces: rules, not boxes

Separation comes from **hairline rules and whitespace**, not from every element floating in
its own rounded box.

- `--color-card-shadow` is `none`. Do not add `box-shadow` to cards, post rows, list items,
  banners, or rail widgets.
- `--shadow-overlay` is only for things that genuinely float above the page: dropdown menus,
  dialogs, popovers, the reaction picker.
- A list of like things (feed, members, notifications, conversations, leaderboard rows) is
  **one surface with `border-bottom: 1px solid var(--color-border-light)` between rows**, not
  N bordered cards with gaps.
- Radius: `--radius-md` (6px) for controls, `--radius-lg` (10px) for surfaces. Nothing larger
  except avatars (`--radius-full`).

## 4. No emoji as iconography

Emoji are user content, not an icon set.

- Sidebar space list, post meta rows, and any dense list: use a **6px colour dot** derived
  from `space.color` (fall back to `--color-text-muted`), never the space emoji.
- The space emoji may appear at display size on the **space page header** and in the space
  editing form, where it is the subject rather than a bullet.
- Reaction emoji render inside the reaction control at a fixed `font-size: 13px` with
  `line-height: 1`, never inline in a text run.

## 5. Restraint in metadata

- **Level chips (`L1`, `L2`) do not belong in the feed.** Level appears on profiles, the
  leaderboard, and member cards only.
- A post meta row is: author name · space dot + name · timestamp. Nothing else.
- Role badges appear only for staff (Admin / Instructor / Moderator), never for members.
- Prefer "3 comments" over a badge; prefer nothing over "0 comments".

## 6. Density and rhythm

- Feed row vertical padding: `var(--space-6)` (24px); the gap between the avatar gutter and
  content is `var(--space-4)`.
- Page heading block sits above a hairline with `var(--space-6)` beneath it.
- Section spacing: `var(--space-10)` between major page sections, `var(--space-5)` within.
- Never centre body copy. Empty states are left-aligned with the content they replace,
  except the full-page empty state, which may centre.

## 7. Interaction

- Every interactive element has a visible `:hover` and a `:focus-visible` ring.
- Hover on a row = `background: var(--color-surface-sunk)`, not a border colour change.
- Transitions use `--transition-fast` for state, `--transition-base` for layout.
- Respect `prefers-reduced-motion` (handled globally).

## 8. Writing

Sentence case everywhere — no Title Case buttons, no ALL-CAPS except mono eyebrows.
Actions keep the same verb through the flow ("Publish" → "Published"). Empty states say what
to do next, not "Nothing here yet". Errors say what happened and how to fix it.

## 9. Brand layer (HirenSpeaks)

The public site wears the HirenSpeaks brand; the reading room underneath doesn't change.
Three colours and one face, set once in `globals.css`. Components never name them —
they use the theme variables, which point at them.

| Token | Value | Feeds |
|---|---|---|
| `--brand-rust` | `#D2531F` | `--color-primary` in **both** modes |
| `--brand-paper` | `#E8E4DD` | `--color-bg` (light), `--color-text-primary` (dark) |
| `--brand-ink` | `#161412` | `--color-text-primary` (light), `--color-bg` (dark) |

- Rust doesn't shift between modes. Its washes (`--color-primary-light`, `-tint`) do:
  pale on paper, a dark ember glow on ink — never a pale wash in dark mode.
- Text on a rust fill uses `--color-on-primary` (white) and is **semibold**. White on
  `#D2531F` is about 4.2:1; the weight is what carries it at button sizes.
- Cards stay white (light) or a step above ink (dark) so they lift off the ground; borders
  and rules are a step darker than paper so they still read on it.
- Never hardcode a brand hex in a module. The only literals live where CSS variables can't
  reach (OG images, chart palettes, email HTML), each commented with its token.

**Display type.** `--font-display` (Archivo Black, falling back to Oswald / Arial Narrow /
Impact) sets **public-page headlines**: hero and page titles, the home page's card and
closing titles, proof-strip figures, pricing plan names and prices, webinar and workshop titles, the course catalog and
course-detail titles, `/p/[slug]` headings, and auth-page headings. Use the `.display`
utility, or in a module:

```css
font-family: var(--font-display);
font-weight: var(--display-weight);      /* 400 — the face's only weight; never 600/700 */
letter-spacing: var(--display-tracking); /* -0.01em */
line-height: var(--display-line);        /* 1.1 for big lines */
```

It stops at the door of the app. Post titles, comments, lesson prose, space and profile
headings stay on `--font-serif` — that's content, and content reads in the serif. Mono
eyebrows stay mono everywhere; the display face is never set at eyebrow size or in caps.

**Workshop landing pages** (`/workshops/[slug]`) follow the HirenSpeaks slide deck, and are
the one exception to §1: headlines end in a rust full stop and the header carries a rust
right edge. Eyebrows, numerals and tags there still stay off the accent.
