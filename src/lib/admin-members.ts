import { db } from "@/lib/db";
import type { Prisma, UserRole } from "@prisma/client";

// Server-side data helpers for the creator panel's Members module.
// Every helper fails soft (empty page / zeroed stats) so a database hiccup
// degrades the screen instead of crashing it — same contract as lib/community.ts.

/** A member is "active" if they've been seen inside this window. */
const ACTIVE_WINDOW_DAYS = 30;

export type MemberSort = "newest" | "oldest" | "name" | "xp" | "active";
export type MemberStatusFilter = "all" | "active" | "inactive";

export interface AdminMember {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
  createdAt: string;
  lastSeenAt: string | null;
  enrollmentCount: number;
  completedCount: number;
  xp: number;
}

export interface AdminMembersPage {
  members: AdminMember[];
  total: number;
  page: number;
  pages: number;
}

export interface AdminMembersQuery {
  q?: string | null;
  role?: string | null;
  status?: string | null;
  sort?: string | null;
  page?: number;
  take?: number;
}

const EMPTY: AdminMembersPage = { members: [], total: 0, page: 1, pages: 1 };

function activeSince(): Date {
  return new Date(Date.now() - ACTIVE_WINDOW_DAYS * 86400000);
}

function orderFor(sort: MemberSort): Prisma.UserOrderByWithRelationInput {
  switch (sort) {
    case "oldest":
      return { createdAt: "asc" };
    case "name":
      return { name: "asc" };
    case "xp":
      return { xp: "desc" };
    case "active":
      return { lastSeenAt: "desc" };
    default:
      return { createdAt: "desc" };
  }
}

export function normaliseSort(value?: string | null): MemberSort {
  return value === "oldest" || value === "name" || value === "xp" || value === "active" ? value : "newest";
}

export function normaliseRole(value?: string | null): UserRole | null {
  return value === "ADMIN" || value === "INSTRUCTOR" || value === "STUDENT" ? value : null;
}

export function normaliseStatus(value?: string | null): MemberStatusFilter {
  return value === "active" || value === "inactive" ? value : "all";
}

export async function getAdminMembers(query: AdminMembersQuery): Promise<AdminMembersPage> {
  const take = Math.min(100, Math.max(1, query.take ?? 25));
  const page = Math.max(1, query.page ?? 1);

  try {
    // Conditions are composed into AND so the free-text OR can never be
    // clobbered by the status filter's own OR.
    const and: Prisma.UserWhereInput[] = [];

    const q = query.q?.trim();
    if (q) {
      and.push({
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
        ],
      });
    }

    const role = normaliseRole(query.role);
    if (role) and.push({ role });

    const status = normaliseStatus(query.status);
    if (status === "active") and.push({ lastSeenAt: { gte: activeSince() } });
    if (status === "inactive") {
      // On MongoDB a `null` filter only matches an explicit null, not a field
      // that was never written — seeded users have no `lastSeenAt` at all, so
      // `isSet: false` is required for them to count as inactive.
      and.push({
        OR: [
          { lastSeenAt: { isSet: false } },
          { lastSeenAt: null },
          { lastSeenAt: { lt: activeSince() } },
        ],
      });
    }

    const where: Prisma.UserWhereInput = and.length ? { AND: and } : {};

    const [rows, total] = await Promise.all([
      db.user.findMany({
        where,
        orderBy: orderFor(normaliseSort(query.sort)),
        skip: (page - 1) * take,
        take,
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          role: true,
          xp: true,
          createdAt: true,
          lastSeenAt: true,
        },
      }),
      db.user.count({ where }),
    ]);

    const ids = rows.map((r) => r.id);

    // Two grouped queries rather than a count per row — no N+1.
    const [enrolled, completed] = ids.length
      ? await Promise.all([
          db.enrollment.groupBy({
            by: ["userId"],
            where: { userId: { in: ids } },
            _count: { _all: true },
          }),
          db.enrollment.groupBy({
            by: ["userId"],
            where: { userId: { in: ids }, status: "COMPLETED" },
            _count: { _all: true },
          }),
        ])
      : [[], []];

    const enrolledBy = new Map(enrolled.map((e) => [e.userId, e._count._all]));
    const completedBy = new Map(completed.map((e) => [e.userId, e._count._all]));

    return {
      members: rows.map((r) => ({
        id: r.id,
        name: r.name ?? "Member",
        email: r.email,
        image: r.image,
        role: r.role,
        xp: r.xp,
        createdAt: r.createdAt.toISOString(),
        lastSeenAt: r.lastSeenAt ? r.lastSeenAt.toISOString() : null,
        enrollmentCount: enrolledBy.get(r.id) ?? 0,
        completedCount: completedBy.get(r.id) ?? 0,
      })),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / take)),
    };
  } catch (err) {
    console.error("[admin-members] getAdminMembers failed:", (err as Error).message);
    return EMPTY;
  }
}

export interface MemberStats {
  total: number;
  active: number;
  newThisMonth: number;
  /** Completed enrollments as a share of all enrollments, 0–100. */
  completionRate: number;
}

export async function getMemberStats(): Promise<MemberStats> {
  try {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const [total, active, newThisMonth, enrollments, completed] = await Promise.all([
      db.user.count(),
      db.user.count({ where: { lastSeenAt: { gte: activeSince() } } }),
      db.user.count({ where: { createdAt: { gte: monthStart } } }),
      db.enrollment.count(),
      db.enrollment.count({ where: { status: "COMPLETED" } }),
    ]);

    return {
      total,
      active,
      newThisMonth,
      completionRate: enrollments > 0 ? Math.round((completed / enrollments) * 100) : 0,
    };
  } catch (err) {
    console.error("[admin-members] getMemberStats failed:", (err as Error).message);
    return { total: 0, active: 0, newThisMonth: 0, completionRate: 0 };
  }
}

/**
 * Removes a member and everything that can't cascade to them.
 *
 * MongoDB can't cascade through `Comment`'s self-relation (`parentId` is
 * NoAction), so replies must go before the comments they hang off — including
 * replies other people left on this member's posts and comments.
 */
export async function deleteMemberDeep(userId: string) {
  const [ownComments, ownPosts] = await Promise.all([
    db.comment.findMany({ where: { authorId: userId }, select: { id: true } }),
    db.post.findMany({ where: { authorId: userId }, select: { id: true } }),
  ]);
  const commentIds = ownComments.map((c) => c.id);
  const postIds = ownPosts.map((p) => p.id);

  if (commentIds.length) {
    await db.comment.deleteMany({ where: { parentId: { in: commentIds } } });
  }
  if (postIds.length) {
    await db.comment.deleteMany({ where: { postId: { in: postIds }, parentId: { not: null } } });
    await db.comment.deleteMany({ where: { postId: { in: postIds } } });
  }
  await db.comment.deleteMany({ where: { authorId: userId, parentId: { not: null } } });
  await db.comment.deleteMany({ where: { authorId: userId } });

  await db.user.delete({ where: { id: userId } });
}

/** True when removing/demoting this user would leave the school with no admin. */
export async function isLastAdmin(userId: string): Promise<boolean> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (user?.role !== "ADMIN") return false;
  const admins = await db.user.count({ where: { role: "ADMIN" } });
  return admins <= 1;
}
