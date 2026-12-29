import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";

// Server-side helpers for the campaigns module. Read helpers fail soft (empty
// list) so a missing DB degrades the page instead of crashing it; writes live in
// the /api/admin/campaigns routes.

// ─── Audiences ───────────────────────────────────────────────────────────────
//
// `Campaign` has no audience column, so the selector is not persisted: it is
// chosen in the wizard and resolved at send time (POST .../send accepts it).
// Adding a column would mean touching the schema, which this module doesn't own.

export type AudienceId =
  | "all"
  | "students"
  | "active7d"
  | `enrolled:${string}`
  | `completed:${string}`;

export function parseAudience(raw: string | null | undefined): AudienceId {
  const value = (raw ?? "all").trim();
  if (value === "all" || value === "students" || value === "active7d") return value;
  const m = /^(enrolled|completed):([a-f0-9]{24})$/.exec(value);
  if (m) return value as AudienceId;
  return "all";
}

export function audienceLabel(audience: AudienceId, courseTitle?: string | null): string {
  if (audience === "all") return "All members";
  if (audience === "students") return "Learners only";
  if (audience === "active7d") return "Active in the last 7 days";
  const [kind] = audience.split(":");
  const course = courseTitle ?? "a course";
  return kind === "enrolled" ? `Enrolled in ${course}` : `Completed ${course}`;
}

const ACTIVE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/** Resolves an audience to the users it targets (only those with an email). */
export async function resolveAudience(audience: AudienceId) {
  const base: Prisma.UserWhereInput = { email: { not: "" } };

  if (audience === "students") base.role = "STUDENT";
  if (audience === "active7d") base.lastSeenAt = { gte: new Date(Date.now() - ACTIVE_WINDOW_MS) };

  if (audience.startsWith("enrolled:") || audience.startsWith("completed:")) {
    const [kind, courseId] = audience.split(":");
    const enrollments = await db.enrollment.findMany({
      where: { courseId, ...(kind === "completed" ? { status: "COMPLETED" } : {}) },
      select: { userId: true },
    });
    const ids = enrollments.map((e) => e.userId);
    if (ids.length === 0) return [];
    base.id = { in: ids };
  }

  return db.user.findMany({
    where: base,
    select: { id: true, email: true, name: true },
    orderBy: { createdAt: "asc" },
  });
}

export async function getAudienceCount(audience: AudienceId): Promise<number> {
  try {
    return (await resolveAudience(audience)).length;
  } catch {
    return 0;
  }
}

// ─── Reads ───────────────────────────────────────────────────────────────────

export interface CampaignRow {
  id: string;
  name: string;
  type: string;
  subject: string | null;
  body: string;
  status: string;
  recipients: number;
  scheduledAt: string | null;
  sentAt: string | null;
  createdAt: string;
  sent: number;
  opened: number;
  clicked: number;
  openRate: number | null;
  clickRate: number | null;
}

type StatTotals = { SENT: number; DELIVERED: number; OPENED: number; CLICKED: number };

function emptyTotals(): StatTotals {
  return { SENT: 0, DELIVERED: 0, OPENED: 0, CLICKED: 0 };
}

/** One groupBy for every campaign's stats — no per-row queries. */
async function statTotals(campaignIds: string[]): Promise<Map<string, StatTotals>> {
  const totals = new Map<string, StatTotals>();
  if (campaignIds.length === 0) return totals;

  const grouped = await db.campaignStat.groupBy({
    by: ["campaignId", "action"],
    where: { campaignId: { in: campaignIds } },
    _count: { _all: true },
  });

  for (const g of grouped) {
    const row = totals.get(g.campaignId) ?? emptyTotals();
    row[g.action as keyof StatTotals] = g._count._all;
    totals.set(g.campaignId, row);
  }
  return totals;
}

function toRow(
  c: {
    id: string; name: string; type: string; subject: string | null; body: string;
    status: string; recipients: number; scheduledAt: Date | null; sentAt: Date | null; createdAt: Date;
  },
  totals: StatTotals
): CampaignRow {
  const sent = totals.SENT;
  const rate = (n: number) => (sent > 0 ? Math.round((n / sent) * 1000) / 10 : null);
  return {
    id: c.id,
    name: c.name,
    type: c.type,
    subject: c.subject,
    body: c.body,
    status: c.status,
    recipients: c.recipients,
    scheduledAt: c.scheduledAt ? c.scheduledAt.toISOString() : null,
    sentAt: c.sentAt ? c.sentAt.toISOString() : null,
    createdAt: c.createdAt.toISOString(),
    sent,
    opened: totals.OPENED,
    clicked: totals.CLICKED,
    openRate: rate(totals.OPENED),
    clickRate: rate(totals.CLICKED),
  };
}

export async function getCampaigns(): Promise<CampaignRow[]> {
  try {
    const campaigns = await db.campaign.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
    const totals = await statTotals(campaigns.map((c) => c.id));
    return campaigns.map((c) => toRow(c, totals.get(c.id) ?? emptyTotals()));
  } catch {
    return [];
  }
}

export async function getCampaign(id: string): Promise<CampaignRow | null> {
  try {
    const c = await db.campaign.findUnique({ where: { id } });
    if (!c) return null;
    const totals = await statTotals([c.id]);
    return toRow(c, totals.get(c.id) ?? emptyTotals());
  } catch {
    return null;
  }
}

export interface CampaignSummary {
  totalSent: number;
  avgOpenRate: number | null;
  avgClickRate: number | null;
  scheduled: number;
  drafts: number;
}

export async function getCampaignSummary(rows: CampaignRow[]): Promise<CampaignSummary> {
  const sentRows = rows.filter((r) => r.status === "SENT" && r.sent > 0);
  const avg = (pick: (r: CampaignRow) => number) =>
    sentRows.length === 0
      ? null
      : Math.round((sentRows.reduce((n, r) => n + pick(r), 0) / sentRows.reduce((n, r) => n + r.sent, 0)) * 1000) / 10;

  return {
    totalSent: rows.reduce((n, r) => n + r.sent, 0),
    avgOpenRate: avg((r) => r.opened),
    avgClickRate: avg((r) => r.clicked),
    scheduled: rows.filter((r) => r.status === "SCHEDULED").length,
    drafts: rows.filter((r) => r.status === "DRAFT").length,
  };
}

/** Courses offered as audience targets in the wizard. */
export async function getAudienceCourses() {
  try {
    return await db.course.findMany({
      where: { isPublished: true },
      select: { id: true, title: true },
      orderBy: { title: "asc" },
      take: 50,
    });
  } catch {
    return [];
  }
}

/** Plain-text campaign body → simple HTML paragraphs. */
export function campaignHtml(body: string, recipientName?: string | null): string {
  const greeting = recipientName ? `<p>Hi ${escapeHtml(recipientName)},</p>` : "";
  const paragraphs = body
    .split(/\n{2,}/)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br />")}</p>`)
    .join("");
  return `<div style="font-family:Georgia,serif;font-size:16px;line-height:1.6;color:#1c1917;">${greeting}${paragraphs}</div>`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
