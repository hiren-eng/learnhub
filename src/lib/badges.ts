import { db } from "@/lib/db";
import { getTopicMap } from "@/lib/topics";

/* Course-completion badges on the community profile (feedback §1).
 *
 * Derived, not stored. The gamification system already records completion —
 * `Enrollment.status = COMPLETED` is set by /api/progress, which also awards the
 * +100 points and issues the certificate — so a badge table would be a second
 * source of truth for a fact we already have. Reuse, don't rebuild.
 *
 * Because it's derived, it also repairs itself: unpublish a course or unwind a
 * completion and the badge goes with it. */

export interface BadgeDTO {
  key: string;
  /** The track the member finished, falling back to the course title. */
  label: string;
  detail: string;
  color: string | null;
  href: string | null;
  earnedAt: string | null;
}

export async function getMemberBadges(userId: string, take = 8): Promise<BadgeDTO[]> {
  try {
    const [completed, topicMap] = await Promise.all([
      db.enrollment.findMany({
        where: { userId, status: "COMPLETED" },
        orderBy: { completedAt: "desc" },
        take,
        select: {
          completedAt: true,
          course: { select: { slug: true, title: true, topicSlugs: true, isPublished: true } },
        },
      }),
      getTopicMap(),
    ]);

    return completed.map((e) => {
      const topic = e.course.topicSlugs
        .map((slug) => topicMap.get(slug))
        .find((t) => t !== undefined);
      return {
        key: e.course.slug,
        label: topic?.label ?? e.course.title,
        detail: `Completed ${e.course.title}`,
        color: topic?.color ?? null,
        href: e.course.isPublished ? `/courses/${e.course.slug}` : null,
        earnedAt: e.completedAt ? e.completedAt.toISOString() : null,
      };
    });
  } catch {
    return [];
  }
}
