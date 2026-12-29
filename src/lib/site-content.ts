/* ═══════════════════════════════════════════════════════════════════════════
   Marketing copy — the one file to edit when Hiren signs off on wording.

   Everything the public pages say lives here rather than being scattered through
   JSX, so confirming copy is a single-file change and never a rebuild of a page.
   Lines marked ⚠ are the open decisions from the feedback doc; CONTENT-TODO.md
   lists them all with owners.

   Anything genuinely unknown is `null` here, and the pages omit the section
   rather than inventing a number — an invented guarantee is worse than none.
   ═══════════════════════════════════════════════════════════════════════════ */

import foundersFile from "../../content/founders.json";

/** ⚠ Not locked. User-facing on every screen (header, browser tab, emails). */
export const BRAND = {
  name: "LearnHub",
  /** Shown under the wordmark on the marketing pages. */
  tagline: "SEO, AEO & GEO — taught by people who run it for real brands.",
} as const;

/**
 * The single primary action, repeated in the hero and the footer CTA. One
 * action, never two competing buttons (feedback §7.1, §7.9).
 */
export const PRIMARY_CTA = { label: "Explore courses", href: "/courses" } as const;

/** The secondary door, used only where browsing isn't the point (e.g. pricing). */
export const SECONDARY_CTA = { label: "See pricing", href: "/pricing" } as const;

// ─── Founders ────────────────────────────────────────────────────────────────
// Matched to real staff accounts by email at render time (see getFounders in
// src/lib/site.ts) so the photo and name come from the account they already
// maintain. These entries are the fallback before those accounts exist.

export interface FounderSeed {
  email: string;
  name: string;
  /** ⚠ Confirm titles with Hiren. ⚠ Abhishek's surname is still pending. */
  role: string;
}

// content/founders.json is read by the seed too, so the staff accounts it
// creates and the bylines these pages render are the same list by construction.
export const FOUNDERS: FounderSeed[] = foundersFile.founders;

// ─── Home page ───────────────────────────────────────────────────────────────

export const HERO = {
  /** ⚠ Hiren to finalize exact copy. One headline for both ICPs — no tabs. */
  headline: "Learn SEO, AEO & GEO from someone who's run it for real brands",
  subline:
    "Search is splitting into three: classic rankings, answer engines, and what generative models say about you. We teach all three the way we run them for clients — with the checklists, prompts and audits we actually use.",
} as const;

/**
 * Authority strip — a short stat row, not a paragraph (feedback §7.2).
 * ⚠ Hiren to confirm final numbers before ad spend.
 */
export const AUTHORITY_STATS: { value: string; label: string }[] = [
  { value: "10+", label: "Years running agency SEO" },
  { value: "27", label: "People on the team" },
  { value: "BFSI · D2C · SaaS · Healthcare", label: "Client verticals shipped" },
];

/**
 * Who this is for — two short blocks, not a page split. Each links to the track
 * that ICP should start on; `topicSlug` is resolved against the shared taxonomy
 * so the link follows the course, not a hardcoded URL.
 */
export interface AudienceBlock {
  key: "professionals" | "agencies";
  title: string;
  body: string;
  /** Slug from the Topic taxonomy — the track this ICP should start on. */
  topicSlug: string;
  linkLabel: string;
}

export const AUDIENCE: AudienceBlock[] = [
  {
    key: "professionals",
    title: "Working professionals",
    body: "You want search on your CV before it's table stakes. Start with the fundamentals, finish with an audit you can show a hiring manager — and a certificate that says you did the work.",
    topicSlug: "seo",
    linkLabel: "Start with the SEO track",
  },
  {
    key: "agencies",
    title: "Agency owners",
    body: "You're already selling search and clients are asking about AI answers. Learn what to say, what to charge for it, and take the audit template straight into your next pitch.",
    topicSlug: "geo",
    linkLabel: "Start with the AEO/GEO track",
  },
];

// ─── Pricing ─────────────────────────────────────────────────────────────────

/**
 * Two plans, identical access — the differentiator is commitment length, not
 * feature-gating (feedback §4). Seeded into MembershipPlan by `npm run seed`;
 * the page reads the DB and falls back to these so /pricing is never blank.
 */
export interface PlanSeed {
  slug: string;
  name: string;
  price: number;
  months: number;
  /** The single highlighted differentiator. null = this plan has none. */
  bonus: string | null;
  sortOrder: number;
}

export const PLANS: PlanSeed[] = [
  { slug: "6-months", name: "6 months", price: 8000, months: 6, bonus: null, sortOrder: 0 },
  {
    slug: "12-months",
    name: "12 months",
    price: 12000,
    months: 12,
    // ⚠ Hiren to confirm: 1:1 call, or an audit. Whichever it is, it stays the
    // one highlighted row — never buried in a feature list.
    bonus: "A 1:1 session with Hiren & Abhishek (or a full audit — final call TBD)",
    sortOrder: 1,
  },
];

/** Read identically across both columns — that's the point (feedback §4). */
export const PLAN_FEATURES: string[] = [
  "Full course library (SEO / AEO / GEO)",
  "Community access",
  "Weekly & monthly content updates",
  "Webinar and workshop access",
];

/**
 * ⚠ Do we have a guarantee? Until Hiren says yes and gives the terms this stays
 * null and the page shows nothing — an invented refund promise is a liability.
 */
export const GUARANTEE: string | null = null;

/**
 * ⚠ Relationship to the ₹99 AI Visibility Audit tripwire is undecided. When
 * Hiren rules, set this to the line the pricing page should show people who
 * already bought the audit (e.g. crediting it toward membership).
 */
export const AUDIT_TRIPWIRE_NOTE: string | null = null;

// ─── FAQ ─────────────────────────────────────────────────────────────────────
// Drafted once, shown on /pricing in full and on the home page as the same list
// (feedback §7.8 — reuse, don't write separate copy).

export interface FaqItem {
  q: string;
  a: string;
  /** Home page shows only the questions cold traffic asks. */
  onHome?: boolean;
}

export const FAQ: FaqItem[] = [
  {
    q: "Is this beginner-friendly?",
    a: "Yes. The SEO track starts from what a crawler is and what a search engine does with a page. If you've never run a site audit, start there — nothing assumes prior training.",
    onHome: true,
  },
  {
    q: "Do I need agency or professional experience?",
    a: "No. Roughly half of what we teach is the same whether you're doing it for your own employer or for clients. The agency-specific material — pricing, scoping, pitching — is marked as such so you can skip it if it isn't yours.",
    onHome: true,
  },
  {
    q: "What's included in the membership?",
    a: "The full course library across SEO, AEO and GEO, the community, every live webinar and workshop, and the replay archive. Content is updated weekly to monthly as search changes — the membership is access to that stream, not to a fixed set of videos.",
    onHome: true,
  },
  {
    q: "What's the difference between the 6- and 12-month plans?",
    a: "Access is identical. The 12-month plan costs less per month and includes one extra session with us. Nothing is feature-gated — you're choosing how long you want continued access, not which tier you're on.",
    onHome: true,
  },
  {
    q: "Can I upgrade from 6 to 12 months part-way through?",
    a: "Yes. Upgrading mid-term credits what you've already paid against the 12-month price, so you only pay the difference. Write to us from the email you signed up with.",
  },
  {
    q: "What happens when my term ends?",
    a: "Your community profile, posts and certificates stay yours. Course access and new content pause until you renew — nothing is deleted.",
  },
  {
    // ⚠ Copy depends on the refund decision above. Keep it factual until then.
    q: "What's the refund policy?",
    a: "Write to us within the first week of your term and we'll sort it out with you directly. Final written policy is being confirmed — ask before you buy if it matters to your decision.",
  },
];

// ─── Catalog behaviour ───────────────────────────────────────────────────────

/**
 * Below this many enrolments a course card shows cohort language instead of the
 * raw counter. "0 enrolled" at launch undermines the exact trust the byline is
 * there to build (feedback §1). Raise it once real volume exists.
 */
export const ENROLMENT_DISPLAY_THRESHOLD = 25;

/** Shown in place of the counter under the threshold. `{month}` is filled in. */
export const COHORT_LABEL = "{month} cohort now open";

/**
 * A raw "0 enrolled" at launch undermines exactly the trust a course card is
 * built to earn, so below the threshold the card names the cohort instead of
 * the count (feedback §1). Lives here — beside its knobs, and free of any
 * server-only import so course cards can call it on the client.
 */
export function enrolmentLabel(count: number, now = new Date()): string {
  if (count >= ENROLMENT_DISPLAY_THRESHOLD) {
    return `${count.toLocaleString("en-IN")} enrolled`;
  }
  const month = new Intl.DateTimeFormat("en-IN", { month: "long" }).format(now);
  return COHORT_LABEL.replace("{month}", month);
}
