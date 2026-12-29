import { db } from "@/lib/db";

// Server-side aggregations for the creator panel.
//
// Every helper fails soft — a database problem degrades a figure to zero or an
// empty list rather than 500-ing the whole page (same contract as
// `src/lib/student.ts`). Nothing here invents data: if the schema can't answer
// a question, the panel that asked it was removed rather than filled with
// plausible-looking numbers.

const DAY_MS = 86_400_000;

/**
 * A headline figure. `value` is the all-time total; `deltaPct` compares the
 * last 30 days against the 30 before that, as a *relative* percentage change,
 * consistently for every metric (including rates, so "+10%" always means "a
 * tenth better than last month"). It is `null` when the previous window is
 * empty — a first month has no baseline, and "+∞%" is not a number to show
 * someone.
 */
export interface Metric {
  value: number;
  deltaPct: number | null;
}

export interface DashboardStats {
  revenue: Metric;
  members: Metric;
  enrollments: Metric;
  completionRate: Metric;
}

export interface AnalyticsStats {
  revenue: Metric;
  enrollments: Metric;
  completionRate: Metric;
  activeLearners: Metric;
}

export interface MonthPoint {
  month: string;
  revenue: number;
}

export interface EnrollmentPoint {
  month: string;
  enrollments: number;
}

export interface TrendPoint {
  label: string;
  value: number;
}

export interface TopCourseRow {
  id: string;
  title: string;
  slug: string;
  enrollments: number;
  revenue: number;
  /** Share of the leading course, so the top row's bar reads 100%. */
  sharePct: number;
}

export interface RecentEnrollmentRow {
  id: string;
  user: { id: string; name: string; image: string | null; email: string };
  course: { id: string; title: string };
  createdAt: Date;
  status: string;
}

export interface CourseCompletionRow {
  id: string;
  title: string;
  enrollments: number;
  completionPct: number;
}

export interface EngagementStats {
  posts: number;
  comments: number;
  activeMembers7d: number;
  lessonsCompleted30d: number;
}

export interface RecentCampaignRow {
  id: string;
  name: string;
  type: string;
  status: string;
  openRate: number | null;
  clickRate: number | null;
}

const EMPTY_METRIC: Metric = { value: 0, deltaPct: null };

function relativeDelta(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}

function windows(days = 30) {
  const now = Date.now();
  return {
    start: new Date(now - days * DAY_MS),
    prevStart: new Date(now - 2 * days * DAY_MS),
  };
}

const SUCCEEDED = "SUCCEEDED" as const;

// ─── Month bucketing ─────────────────────────────────────────────────────────
// Mongo can't group by calendar month through Prisma, so we pull one window of
// rows and bucket in memory. Buckets are pre-seeded for every month in range so
// a quiet month renders as a zero rather than a gap in the axis.

const MONTH_FMT = new Intl.DateTimeFormat("en-US", { month: "short" });
const DAY_FMT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function monthBuckets(months: number) {
  const now = new Date();
  const buckets: { key: string; label: string; start: Date }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({ key: monthKey(d), label: MONTH_FMT.format(d), start: d });
  }
  return buckets;
}

function dayBuckets(days: number) {
  const now = new Date();
  const buckets: { key: string; label: string; start: Date }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    buckets.push({ key: dayKey(d), label: DAY_FMT.format(d), start: d });
  }
  return buckets;
}

// ─── Headline figures ────────────────────────────────────────────────────────

export async function getDashboardStats(): Promise<DashboardStats> {
  try {
    const { start, prevStart } = windows(30);
    const curRange = { gte: start };
    const prevRange = { gte: prevStart, lt: start };

    const [
      revenueAll,
      revenueCur,
      revenuePrev,
      membersAll,
      membersCur,
      membersPrev,
      enrollAll,
      enrollCur,
      enrollPrev,
      completedAll,
      completedCur,
      completedPrev,
    ] = await Promise.all([
      db.payment.aggregate({ _sum: { amount: true }, where: { status: SUCCEEDED } }),
      db.payment.aggregate({ _sum: { amount: true }, where: { status: SUCCEEDED, createdAt: curRange } }),
      db.payment.aggregate({ _sum: { amount: true }, where: { status: SUCCEEDED, createdAt: prevRange } }),
      db.user.count(),
      db.user.count({ where: { createdAt: curRange } }),
      db.user.count({ where: { createdAt: prevRange } }),
      db.enrollment.count(),
      db.enrollment.count({ where: { createdAt: curRange } }),
      db.enrollment.count({ where: { createdAt: prevRange } }),
      db.enrollment.count({ where: { status: "COMPLETED" } }),
      db.enrollment.count({ where: { status: "COMPLETED", createdAt: curRange } }),
      db.enrollment.count({ where: { status: "COMPLETED", createdAt: prevRange } }),
    ]);

    const rateAll = enrollAll > 0 ? (completedAll / enrollAll) * 100 : 0;
    const rateCur = enrollCur > 0 ? (completedCur / enrollCur) * 100 : 0;
    const ratePrev = enrollPrev > 0 ? (completedPrev / enrollPrev) * 100 : 0;

    return {
      revenue: {
        value: revenueAll._sum.amount ?? 0,
        deltaPct: relativeDelta(revenueCur._sum.amount ?? 0, revenuePrev._sum.amount ?? 0),
      },
      members: { value: membersAll, deltaPct: relativeDelta(membersCur, membersPrev) },
      enrollments: { value: enrollAll, deltaPct: relativeDelta(enrollCur, enrollPrev) },
      completionRate: { value: rateAll, deltaPct: relativeDelta(rateCur, ratePrev) },
    };
  } catch (err) {
    console.error("[admin-stats] getDashboardStats failed:", (err as Error).message);
    return {
      revenue: EMPTY_METRIC,
      members: EMPTY_METRIC,
      enrollments: EMPTY_METRIC,
      completionRate: EMPTY_METRIC,
    };
  }
}

/**
 * Analytics headline figures. "Active learners" counts distinct people who
 * completed a lesson in the window — `User.lastSeenAt` only holds the latest
 * value, so it cannot answer "how many were active *last* month" and would
 * have made the delta a guess.
 */
export async function getAnalyticsStats(): Promise<AnalyticsStats> {
  const base = await getDashboardStats();
  try {
    const { start, prevStart } = windows(30);
    const [curLearners, prevLearners] = await Promise.all([
      db.lessonProgress.groupBy({
        by: ["userId"],
        where: { isCompleted: true, completedAt: { gte: start } },
        _count: { _all: true },
      }),
      db.lessonProgress.groupBy({
        by: ["userId"],
        where: { isCompleted: true, completedAt: { gte: prevStart, lt: start } },
        _count: { _all: true },
      }),
    ]);
    return {
      revenue: base.revenue,
      enrollments: base.enrollments,
      completionRate: base.completionRate,
      activeLearners: {
        value: curLearners.length,
        deltaPct: relativeDelta(curLearners.length, prevLearners.length),
      },
    };
  } catch (err) {
    console.error("[admin-stats] getAnalyticsStats failed:", (err as Error).message);
    return {
      revenue: base.revenue,
      enrollments: base.enrollments,
      completionRate: base.completionRate,
      activeLearners: EMPTY_METRIC,
    };
  }
}

// ─── Series ──────────────────────────────────────────────────────────────────

export async function getRevenueSeries(months = 12): Promise<MonthPoint[]> {
  const buckets = monthBuckets(months);
  try {
    const rows = await db.payment.findMany({
      where: { status: SUCCEEDED, createdAt: { gte: buckets[0].start } },
      select: { amount: true, createdAt: true },
    });
    const sums = new Map<string, number>();
    for (const row of rows) {
      const key = monthKey(row.createdAt);
      sums.set(key, (sums.get(key) ?? 0) + row.amount);
    }
    return buckets.map((b) => ({
      month: b.label,
      revenue: Math.round((sums.get(b.key) ?? 0) * 100) / 100,
    }));
  } catch (err) {
    console.error("[admin-stats] getRevenueSeries failed:", (err as Error).message);
    return buckets.map((b) => ({ month: b.label, revenue: 0 }));
  }
}

export async function getEnrollmentSeries(months = 12): Promise<EnrollmentPoint[]> {
  const buckets = monthBuckets(months);
  try {
    const rows = await db.enrollment.findMany({
      where: { createdAt: { gte: buckets[0].start } },
      select: { createdAt: true },
    });
    const counts = new Map<string, number>();
    for (const row of rows) {
      const key = monthKey(row.createdAt);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return buckets.map((b) => ({ month: b.label, enrollments: counts.get(b.key) ?? 0 }));
  } catch (err) {
    console.error("[admin-stats] getEnrollmentSeries failed:", (err as Error).message);
    return buckets.map((b) => ({ month: b.label, enrollments: 0 }));
  }
}

// ─── Range-driven revenue trend (analytics tabs) ─────────────────────────────

export type RangeKey = "7d" | "30d" | "12m";

export const RANGES: { key: RangeKey; label: string }[] = [
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "12m", label: "12 months" },
];

export function parseRange(value: string | string[] | undefined): RangeKey {
  const v = Array.isArray(value) ? value[0] : value;
  return v === "7d" || v === "30d" || v === "12m" ? v : "12m";
}

export function rangeLabel(range: RangeKey): string {
  return RANGES.find((r) => r.key === range)?.label ?? "12 months";
}

export async function getRevenueTrend(range: RangeKey): Promise<TrendPoint[]> {
  if (range === "12m") {
    const series = await getRevenueSeries(12);
    return series.map((p) => ({ label: p.month, value: p.revenue }));
  }

  const buckets = dayBuckets(range === "7d" ? 7 : 30);
  try {
    const rows = await db.payment.findMany({
      where: { status: SUCCEEDED, createdAt: { gte: buckets[0].start } },
      select: { amount: true, createdAt: true },
    });
    const sums = new Map<string, number>();
    for (const row of rows) {
      const key = dayKey(row.createdAt);
      sums.set(key, (sums.get(key) ?? 0) + row.amount);
    }
    return buckets.map((b) => ({
      label: b.label,
      value: Math.round((sums.get(b.key) ?? 0) * 100) / 100,
    }));
  } catch (err) {
    console.error("[admin-stats] getRevenueTrend failed:", (err as Error).message);
    return buckets.map((b) => ({ label: b.label, value: 0 }));
  }
}

// ─── Course rollups ──────────────────────────────────────────────────────────

export async function getTopCourses(limit = 5): Promise<TopCourseRow[]> {
  try {
    const [enrollGroups, payGroups] = await Promise.all([
      db.enrollment.groupBy({ by: ["courseId"], _count: { _all: true } }),
      db.payment.groupBy({
        by: ["courseId"],
        where: { status: SUCCEEDED },
        _sum: { amount: true },
      }),
    ]);

    const enrollments = new Map<string, number>();
    for (const g of enrollGroups) enrollments.set(g.courseId, g._count._all);

    const revenue = new Map<string, number>();
    for (const g of payGroups) {
      if (g.courseId) revenue.set(g.courseId, g._sum.amount ?? 0);
    }

    const ids = Array.from(new Set([...enrollments.keys(), ...revenue.keys()]));
    if (ids.length === 0) return [];

    const courses = await db.course.findMany({
      where: { id: { in: ids } },
      select: { id: true, title: true, slug: true },
    });

    const rows = courses
      .map((c) => ({
        id: c.id,
        title: c.title,
        slug: c.slug,
        enrollments: enrollments.get(c.id) ?? 0,
        revenue: revenue.get(c.id) ?? 0,
        sharePct: 0,
      }))
      .sort((a, b) => b.revenue - a.revenue || b.enrollments - a.enrollments)
      .slice(0, limit);

    // Before any sale lands, revenue can't rank anything — fall back to
    // enrollments so the bars still say something true.
    const byRevenue = rows.some((r) => r.revenue > 0);
    const basis = (r: TopCourseRow) => (byRevenue ? r.revenue : r.enrollments);
    const max = rows.reduce((m, r) => Math.max(m, basis(r)), 0);

    return rows.map((r) => ({
      ...r,
      sharePct: max > 0 ? Math.round((basis(r) / max) * 100) : 0,
    }));
  } catch (err) {
    console.error("[admin-stats] getTopCourses failed:", (err as Error).message);
    return [];
  }
}

export async function getCompletionByCourse(limit = 6): Promise<CourseCompletionRow[]> {
  try {
    const groups = await db.enrollment.groupBy({
      by: ["courseId", "status"],
      _count: { _all: true },
    });
    if (groups.length === 0) return [];

    const totals = new Map<string, { total: number; completed: number }>();
    for (const g of groups) {
      const entry = totals.get(g.courseId) ?? { total: 0, completed: 0 };
      entry.total += g._count._all;
      if (g.status === "COMPLETED") entry.completed += g._count._all;
      totals.set(g.courseId, entry);
    }

    const courses = await db.course.findMany({
      where: { id: { in: Array.from(totals.keys()) } },
      select: { id: true, title: true },
    });

    return courses
      .map((c) => {
        const t = totals.get(c.id) ?? { total: 0, completed: 0 };
        return {
          id: c.id,
          title: c.title,
          enrollments: t.total,
          completionPct: t.total > 0 ? Math.round((t.completed / t.total) * 100) : 0,
        };
      })
      .sort((a, b) => b.completionPct - a.completionPct || b.enrollments - a.enrollments)
      .slice(0, limit);
  } catch (err) {
    console.error("[admin-stats] getCompletionByCourse failed:", (err as Error).message);
    return [];
  }
}

// ─── Activity ────────────────────────────────────────────────────────────────

export async function getRecentEnrollments(limit = 8): Promise<RecentEnrollmentRow[]> {
  try {
    const rows = await db.enrollment.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, image: true, email: true } },
        course: { select: { id: true, title: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      user: {
        id: r.user.id,
        name: r.user.name ?? r.user.email,
        image: r.user.image,
        email: r.user.email,
      },
      course: { id: r.course.id, title: r.course.title },
      createdAt: r.createdAt,
      status: r.status,
    }));
  } catch (err) {
    console.error("[admin-stats] getRecentEnrollments failed:", (err as Error).message);
    return [];
  }
}

export async function getEngagementStats(): Promise<EngagementStats> {
  try {
    const now = Date.now();
    const [posts, comments, activeMembers7d, lessonsCompleted30d] = await Promise.all([
      db.post.count(),
      db.comment.count(),
      db.user.count({ where: { lastSeenAt: { gte: new Date(now - 7 * DAY_MS) } } }),
      db.lessonProgress.count({
        where: { isCompleted: true, completedAt: { gte: new Date(now - 30 * DAY_MS) } },
      }),
    ]);
    return { posts, comments, activeMembers7d, lessonsCompleted30d };
  } catch (err) {
    console.error("[admin-stats] getEngagementStats failed:", (err as Error).message);
    return { posts: 0, comments: 0, activeMembers7d: 0, lessonsCompleted30d: 0 };
  }
}

/**
 * Recent campaigns with real open/click rates derived from `CampaignStat`.
 * Rates are `null` until something has actually been sent, so the panel shows
 * "—" instead of a fabricated 0%.
 */
export async function getRecentCampaigns(limit = 4): Promise<RecentCampaignRow[]> {
  try {
    const campaigns = await db.campaign.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, type: true, status: true },
    });
    if (campaigns.length === 0) return [];

    const stats = await db.campaignStat.groupBy({
      by: ["campaignId", "action"],
      where: { campaignId: { in: campaigns.map((c) => c.id) } },
      _count: { _all: true },
    });

    const counts = new Map<string, Map<string, number>>();
    for (const s of stats) {
      const perCampaign = counts.get(s.campaignId) ?? new Map<string, number>();
      perCampaign.set(s.action, s._count._all);
      counts.set(s.campaignId, perCampaign);
    }

    return campaigns.map((c) => {
      const perCampaign = counts.get(c.id);
      const sent = perCampaign?.get("SENT") ?? 0;
      const rate = (action: string) =>
        sent > 0 ? Math.round(((perCampaign?.get(action) ?? 0) / sent) * 1000) / 10 : null;
      return {
        id: c.id,
        name: c.name,
        type: c.type,
        status: c.status,
        openRate: rate("OPENED"),
        clickRate: rate("CLICKED"),
      };
    });
  } catch (err) {
    console.error("[admin-stats] getRecentCampaigns failed:", (err as Error).message);
    return [];
  }
}
