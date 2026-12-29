import { db } from "@/lib/db";
import { FOUNDERS, PLANS, PLAN_FEATURES } from "@/lib/site-content";
import { excerpt } from "@/lib/text";
import type { CatalogCourse } from "@/lib/student";
import { getPublishedCourses } from "@/lib/student";

/* Server-side data for the public marketing pages (home, pricing, webinars).
 *
 * The home page's course, workshop and community sections all pull live rather
 * than being maintained by hand (feedback §7, "Notes for dev team"), so the page
 * stays accurate as content changes. Every helper fails soft — cold ad traffic
 * must never meet a 500 because the database blinked. */

// ─── Founders ────────────────────────────────────────────────────────────────

export interface FounderView {
  name: string;
  role: string;
  image: string | null;
  /** Community profile, when the founder has an account. */
  href: string | null;
}

/**
 * Real staff accounts win over the config fallback, so the photo the founders
 * already maintain on their profile is the one that appears above the fold.
 */
export async function getFounders(): Promise<FounderView[]> {
  let accounts: { id: string; email: string; name: string | null; image: string | null; headline: string | null }[] = [];
  try {
    accounts = await db.user.findMany({
      where: { email: { in: FOUNDERS.map((f) => f.email) } },
      select: { id: true, email: true, name: true, image: true, headline: true },
    });
  } catch {
    accounts = [];
  }
  const byEmail = new Map(accounts.map((a) => [a.email, a]));

  return FOUNDERS.map((f) => {
    const account = byEmail.get(f.email);
    return {
      name: account?.name ?? f.name,
      role: account?.headline ?? f.role,
      image: account?.image ?? null,
      href: account ? `/community/members/${account.id}` : null,
    };
  });
}

// ─── Plans ───────────────────────────────────────────────────────────────────

export interface PlanView {
  id: string | null;
  name: string;
  price: number;
  months: number;
  /** The figure that actually drives the decision (feedback §4). */
  monthlyEquivalent: number;
  /** The single highlighted differentiator, or null. */
  bonus: string | null;
  features: string[];
}

function fallbackPlans(): PlanView[] {
  return PLANS.map((p) => ({
    id: null,
    name: p.name,
    price: p.price,
    months: p.months,
    monthlyEquivalent: Math.round(p.price / p.months),
    bonus: p.bonus,
    features: PLAN_FEATURES,
  }));
}

/**
 * Plans come from the database so pricing can change without a deploy; the
 * config in site-content.ts is the fallback so /pricing is never blank on a
 * fresh install.
 */
export async function getPlans(): Promise<PlanView[]> {
  try {
    const rows = await db.membershipPlan.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { price: "asc" }],
    });
    if (rows.length === 0) return fallbackPlans();
    return rows.map((r) => {
      const months = r.months ?? monthsForInterval(r.interval);
      return {
        id: r.id,
        name: r.name,
        price: r.price,
        months,
        monthlyEquivalent: months > 0 ? Math.round(r.price / months) : r.price,
        bonus: r.bonus,
        features: r.features.length > 0 ? r.features : PLAN_FEATURES,
      };
    });
  } catch {
    return fallbackPlans();
  }
}

function monthsForInterval(interval: string): number {
  switch (interval) {
    case "MONTHLY":
      return 1;
    case "QUARTERLY":
      return 3;
    case "SEMIANNUAL":
      return 6;
    case "YEARLY":
      return 12;
    default:
      return 12;
  }
}

// ─── Community proof ─────────────────────────────────────────────────────────

export interface WinView {
  id: string;
  excerpt: string;
  author: { name: string; image: string | null };
  createdAt: string;
}

/**
 * Real posts from the Wins space — the same mechanism the pricing page and the
 * home page share (feedback §4 and §7.6: reuse, don't rebuild). Returns an
 * empty list until members actually post, and the callers omit the section
 * rather than showing invented testimonials.
 */
export async function getCommunityWins(take = 6): Promise<WinView[]> {
  try {
    const space = await db.space.findUnique({ where: { slug: "wins" }, select: { id: true, privacy: true } });
    // Only ever surface a public space publicly.
    if (!space || space.privacy !== "PUBLIC") return [];

    const rows = await db.post.findMany({
      where: { spaceId: space.id },
      orderBy: [{ reactionsCount: "desc" }, { createdAt: "desc" }],
      take,
      select: {
        id: true,
        title: true,
        content: true,
        createdAt: true,
        author: { select: { name: true, image: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      excerpt: excerpt(r.title ? `${r.title} — ${r.content}` : r.content, 180),
      author: { name: r.author.name ?? "Member", image: r.author.image },
      createdAt: r.createdAt.toISOString(),
    }));
  } catch {
    return [];
  }
}

// ─── Catalog preview ─────────────────────────────────────────────────────────

/**
 * The 2–3 featured courses on the home page, pulled live from the catalog so
 * the section never goes stale when courses are added or changed.
 */
export async function getFeaturedCourses(take = 3): Promise<CatalogCourse[]> {
  const courses = await getPublishedCourses();
  return courses.slice(0, take);
}
