import { db } from "@/lib/db";
import type { LevelInfo } from "@/lib/community-types";

// ─── Points & levels (FRONTEND.md §7) ────────────────────────────────────────

export const POINTS = {
  POST: 10,
  COMMENT: 5,
  REACTION_RECEIVED: 2,
  POLL_VOTE: 1,
  LESSON_COMPLETED: 20,
  COURSE_COMPLETED: 100,
} as const;

export const LEVEL_THRESHOLDS = [0, 50, 150, 400, 900, 1800, 3500, 6500, 12000];

export function levelForXp(xp: number): LevelInfo {
  let level = 1;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (xp >= LEVEL_THRESHOLDS[i]) level = i + 1;
  }
  const current = LEVEL_THRESHOLDS[level - 1];
  const next = level < LEVEL_THRESHOLDS.length ? LEVEL_THRESHOLDS[level] : null;
  const progressPct = next === null ? 100 : Math.min(100, Math.round(((xp - current) / (next - current)) * 100));
  return { level, current, next, progressPct };
}

// ─── Leaderboard periods ─────────────────────────────────────────────────────

function isoWeek(d: Date): { year: number; week: number } {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return { year: date.getUTCFullYear(), week };
}

export type PeriodKind = "week" | "month" | "all";

export function periodKey(kind: PeriodKind, date = new Date()): string {
  if (kind === "all") return "all_time";
  if (kind === "month") return `month:${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  const { year, week } = isoWeek(date);
  return `week:${year}-W${String(week).padStart(2, "0")}`;
}

export function periodKeys(date = new Date()): string[] {
  return [periodKey("all", date), periodKey("month", date), periodKey("week", date)];
}

// ─── Award points ────────────────────────────────────────────────────────────
// Writes an audit event, bumps User.xp and upserts the per-period leaderboard
// rows. Negative points reverse an earlier award. Never throws — gamification
// must not break the primary action.

export async function awardPoints(userId: string, points: number, reason: string, refId?: string) {
  if (!userId || points === 0) return;
  try {
    await db.$transaction([
      db.pointEvent.create({ data: { userId, points, reason, refId: refId ?? null } }),
      db.user.update({ where: { id: userId }, data: { xp: { increment: points } } }),
      ...periodKeys().map((period) =>
        db.leaderboardEntry.upsert({
          where: { userId_period: { userId, period } },
          update: { points: { increment: points } },
          create: { userId, period, points },
        })
      ),
    ]);
  } catch (err) {
    console.error("[gamification] awardPoints failed:", (err as Error).message);
  }
}
