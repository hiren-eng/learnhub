import { db } from "@/lib/db";
import { levelForXp, periodKey, type PeriodKind } from "@/lib/gamification";
import { BRAND } from "@/lib/site-content";
import {
  canModerateSpace,
  canPostInSpace,
  canViewSpace,
  getMembership,
  getModeratedSpaceIds,
  getVisibleSpaceIds,
  isStaff,
  type Viewer,
} from "@/lib/community-access";
import type {
  AuthorDTO,
  CommentDTO,
  CommunityDTO,
  ConversationDTO,
  FeedFilter,
  FeedPage,
  LeaderboardRow,
  MemberDTO,
  MessageDTO,
  NotificationDTO,
  PollDTO,
  PostDTO,
  ProfileDTO,
  ReactionType,
  SidebarLink,
  SpaceDTO,
  SpaceMemberStatus,
  SpaceRole,
} from "@/lib/community-types";
import { resolveTopicsMany } from "@/lib/topics";
import type { TopicDTO } from "@/lib/topic-types";
import type { Prisma } from "@prisma/client";

// Server-side read helpers for the community portal. Mutations live in the
// /api/community/* route handlers. Helpers fail soft where a missing DB should
// degrade the UI instead of crashing it.

// ─── Community (single tenant, get-or-create) ────────────────────────────────

export const DEFAULT_COMMUNITY_SLUG = "learnhub";

// The launch set. Spaces are rows, and staff add more from /community/settings,
// so giving SEO or AEO/GEO their own space once volume justifies it needs no
// rebuild (feedback §3).
const DEFAULT_SPACES = [
  { name: "General", slug: "general", emoji: "💬", color: "#d2531f", description: "Introduce yourself, share what you're working on and chat with other members.", sortOrder: 0 },
  { name: "Announcements", slug: "announcements", emoji: "📣", color: "#5b5391", description: "Official updates from the team. Only moderators can post here.", sortOrder: 1, isLocked: true },
  { name: "Wins", slug: "wins", emoji: "🎉", color: "#6f7f4a", description: "Rankings, recovered traffic, a client won, a course finished — post the result.", sortOrder: 2 },
  { name: "Questions", slug: "questions", emoji: "❓", color: "#3d6b8f", description: "Stuck on an audit or a lesson? Ask here, and answer one when you can.", sortOrder: 3 },
  { name: "Feedback", slug: "feedback", emoji: "🔒", color: "#8f4a72", privacy: "PRIVATE" as const, description: "Members-only feedback on the courses and the platform.", sortOrder: 4 },
];

export async function getCommunity(): Promise<CommunityDTO> {
  let community = await db.community.findUnique({ where: { slug: DEFAULT_COMMUNITY_SLUG } });
  if (!community) {
    community = await db.community.create({
      data: {
        name: `${BRAND.name} Community`,
        slug: DEFAULT_COMMUNITY_SLUG,
        tagline: "Search people, comparing notes.",
        description:
          "Where members working on SEO, AEO and GEO share what's moving, what broke, and what they'd do differently.",
        // Funnel-agnostic on purpose: webinars, the audit and every future
        // campaign all land here, so the welcome must not name one of them
        // (feedback §3).
        welcomeMessage:
          "Welcome in. Introduce yourself in #general — what you're working on and what you're trying to move. Questions go in #questions, results in #wins.",
        sidebarLinks: [
          { label: "Browse courses", url: "/courses" },
          { label: "Live sessions", url: "/webinars" },
        ],
      },
    });
    await db.space.createMany({
      data: DEFAULT_SPACES.map((s) => ({ ...s, communityId: community!.id })),
    });
  }
  return serializeCommunity(community);
}

export function serializeCommunity(c: {
  id: string; name: string; slug: string; tagline: string | null; description: string | null; image: string | null;
  primaryColor: string | null; welcomeMessage: string | null; sidebarLinks: Prisma.JsonValue | null; privacy: string; createdAt: Date;
}): CommunityDTO {
  const links = Array.isArray(c.sidebarLinks)
    ? (c.sidebarLinks as unknown[]).filter(
        (l): l is SidebarLink => typeof l === "object" && l !== null && typeof (l as SidebarLink).label === "string" && typeof (l as SidebarLink).url === "string"
      )
    : [];
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    tagline: c.tagline,
    description: c.description,
    image: c.image,
    primaryColor: c.primaryColor,
    welcomeMessage: c.welcomeMessage,
    sidebarLinks: links,
    privacy: c.privacy as CommunityDTO["privacy"],
    createdAt: c.createdAt.toISOString(),
  };
}

// ─── Serializers ─────────────────────────────────────────────────────────────

export const authorSelect = {
  id: true, name: true, image: true, role: true, xp: true, username: true, headline: true,
} satisfies Prisma.UserSelect;

type AuthorRow = Prisma.UserGetPayload<{ select: typeof authorSelect }>;

export function toAuthor(u: AuthorRow): AuthorDTO {
  return {
    id: u.id,
    name: u.name ?? "Member",
    image: u.image,
    role: u.role,
    xp: u.xp,
    level: levelForXp(u.xp).level,
    username: u.username,
    headline: u.headline,
  };
}

const spaceLiteSelect = {
  id: true, name: true, slug: true, emoji: true, color: true, privacy: true, isLocked: true,
} satisfies Prisma.SpaceSelect;

const postInclude = {
  author: { select: authorSelect },
  space: { select: spaceLiteSelect },
  poll: { include: { options: { orderBy: { position: "asc" } } } },
} satisfies Prisma.PostInclude;

type PostRow = Prisma.PostGetPayload<{ include: typeof postInclude }>;

interface PostContext {
  reactionsByPost: Map<string, { type: ReactionType; count: number }[]>;
  viewerReactions: Map<string, ReactionType>;
  bookmarked: Set<string>;
  viewerVotes: Map<string, string>; // pollId -> optionId
  moderated: Set<string> | "all";
  /** Hashtags matched against the shared taxonomy → related-course chips. */
  topicsByPost: Map<string, TopicDTO[]>;
}

async function buildPostContext(rows: PostRow[], viewer: Viewer | null): Promise<PostContext> {
  const postIds = rows.map((r) => r.id);
  const pollIds = rows.filter((r) => r.poll).map((r) => r.poll!.id);
  const [grouped, viewerReactions, bookmarks, votes, moderated] = await Promise.all([
    postIds.length
      ? db.reaction.groupBy({ by: ["postId", "type"], where: { postId: { in: postIds } }, _count: { _all: true } })
      : Promise.resolve([]),
    viewer && postIds.length
      ? db.reaction.findMany({ where: { userId: viewer.id, postId: { in: postIds } }, select: { postId: true, type: true } })
      : Promise.resolve([]),
    viewer && postIds.length
      ? db.bookmark.findMany({ where: { userId: viewer.id, postId: { in: postIds } }, select: { postId: true } })
      : Promise.resolve([]),
    viewer && pollIds.length
      ? db.pollVote.findMany({ where: { userId: viewer.id, pollId: { in: pollIds } }, select: { pollId: true, optionId: true } })
      : Promise.resolve([]),
    getModeratedSpaceIds(viewer),
  ]);

  // A post's hashtags become related-course chips wherever they match the
  // shared taxonomy (feedback §1/§3) — one map for the whole page, not a
  // lookup per row.
  const topicLists = await resolveTopicsMany(rows.map((r) => r.hashtags));
  const topicsByPost = new Map(rows.map((r, i) => [r.id, topicLists[i]]));

  const reactionsByPost = new Map<string, { type: ReactionType; count: number }[]>();
  for (const g of grouped) {
    const list = reactionsByPost.get(g.postId) ?? [];
    list.push({ type: g.type as ReactionType, count: g._count._all });
    reactionsByPost.set(g.postId, list);
  }
  for (const list of reactionsByPost.values()) list.sort((a, b) => b.count - a.count);

  return {
    reactionsByPost,
    viewerReactions: new Map(viewerReactions.map((r) => [r.postId, r.type as ReactionType])),
    bookmarked: new Set(bookmarks.map((b) => b.postId)),
    viewerVotes: new Map(votes.map((v) => [v.pollId, v.optionId])),
    moderated,
    topicsByPost,
  };
}

function serializePoll(poll: PostRow["poll"], ctx: PostContext): PollDTO | null {
  if (!poll) return null;
  const totalVotes = poll.options.reduce((n, o) => n + o.votesCount, 0);
  return {
    id: poll.id,
    question: poll.question,
    closesAt: poll.closesAt ? poll.closesAt.toISOString() : null,
    isClosed: poll.closesAt ? poll.closesAt.getTime() < Date.now() : false,
    totalVotes,
    viewerOptionId: ctx.viewerVotes.get(poll.id) ?? null,
    options: poll.options.map((o) => ({ id: o.id, text: o.text, votes: o.votesCount })),
  };
}

function serializePost(row: PostRow, ctx: PostContext, viewer: Viewer | null): PostDTO {
  const staff = !!viewer && isStaff(viewer.role);
  const canModerate = staff || (ctx.moderated !== "all" && !!row.spaceId && ctx.moderated.has(row.spaceId));
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    mediaUrls: row.mediaUrls,
    hashtags: row.hashtags,
    isPinned: row.isPinned,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    author: toAuthor(row.author),
    space: row.space ? { ...row.space, privacy: row.space.privacy as SpaceDTO["privacy"] } : null,
    lessonId: row.lessonId,
    reactionsCount: row.reactionsCount,
    commentsCount: row.commentsCount,
    reactions: ctx.reactionsByPost.get(row.id) ?? [],
    viewerReaction: ctx.viewerReactions.get(row.id) ?? null,
    viewerBookmarked: ctx.bookmarked.has(row.id),
    poll: serializePoll(row.poll, ctx),
    topics: ctx.topicsByPost.get(row.id) ?? [],
    canEdit: !!viewer && (viewer.id === row.authorId || staff),
    canModerate,
  };
}

export async function serializePosts(rows: PostRow[], viewer: Viewer | null): Promise<PostDTO[]> {
  const ctx = await buildPostContext(rows, viewer);
  return rows.map((r) => serializePost(r, ctx, viewer));
}

// ─── Feed ────────────────────────────────────────────────────────────────────

export interface FeedQuery {
  viewer: Viewer | null;
  spaceId?: string | null;
  lessonId?: string | null;
  authorId?: string | null;
  tag?: string | null;
  filter?: FeedFilter;
  cursor?: number; // offset
  take?: number;
}

export const FEED_PAGE_SIZE = 15;

export async function getFeed(q: FeedQuery): Promise<FeedPage> {
  const take = Math.min(50, Math.max(1, q.take ?? FEED_PAGE_SIZE));
  const skip = Math.max(0, q.cursor ?? 0);
  const filter: FeedFilter = q.filter ?? "latest";

  try {
    const where: Prisma.PostWhereInput = {};

    if (q.lessonId) {
      where.lessonId = q.lessonId;
    } else {
      where.lessonId = null;
      if (q.spaceId) {
        where.spaceId = q.spaceId;
      } else {
        const visible = await getVisibleSpaceIds(q.viewer);
        where.spaceId = { in: visible };
      }
    }
    if (q.authorId) where.authorId = q.authorId;
    if (q.tag) where.hashtags = { has: q.tag.toLowerCase() };

    if (filter === "pinned") where.isPinned = true;
    if (filter === "mine") {
      if (!q.viewer) return { posts: [], nextCursor: null };
      where.authorId = q.viewer.id;
    }
    if (filter === "bookmarked") {
      if (!q.viewer) return { posts: [], nextCursor: null };
      const marks = await db.bookmark.findMany({ where: { userId: q.viewer.id }, select: { postId: true } });
      where.id = { in: marks.map((m) => m.postId) };
    }
    if (filter === "top") {
      where.createdAt = { gte: new Date(Date.now() - 30 * 86400000) };
    }

    const orderBy: Prisma.PostOrderByWithRelationInput[] =
      filter === "top"
        ? [{ reactionsCount: "desc" }, { commentsCount: "desc" }, { createdAt: "desc" }]
        : q.spaceId && filter === "latest"
          ? [{ isPinned: "desc" }, { createdAt: "desc" }]
          : [{ createdAt: "desc" }];

    const rows = await db.post.findMany({ where, orderBy, skip, take: take + 1, include: postInclude });
    const hasMore = rows.length > take;
    const page = hasMore ? rows.slice(0, take) : rows;
    const posts = await serializePosts(page, q.viewer);
    return { posts, nextCursor: hasMore ? skip + take : null };
  } catch (err) {
    console.error("[community] getFeed failed:", (err as Error).message);
    return { posts: [], nextCursor: null };
  }
}

export async function getPostById(postId: string, viewer: Viewer | null): Promise<PostDTO | null> {
  try {
    const row = await db.post.findUnique({ where: { id: postId }, include: postInclude });
    if (!row) return null;
    if (row.space) {
      const membership = viewer ? await getMembership(row.space.id, viewer.id) : null;
      if (!canViewSpace(row.space, membership, viewer)) return null;
    }
    const [post] = await serializePosts([row], viewer);
    return post;
  } catch {
    return null;
  }
}

// ─── Comments ────────────────────────────────────────────────────────────────

const commentInclude = { author: { select: authorSelect } } satisfies Prisma.CommentInclude;
type CommentRow = Prisma.CommentGetPayload<{ include: typeof commentInclude }>;

export async function getComments(postId: string, viewer: Viewer | null, canModerate = false): Promise<CommentDTO[]> {
  try {
    const rows = await db.comment.findMany({
      where: { postId },
      orderBy: { createdAt: "asc" },
      include: commentInclude,
    });
    const liked = viewer && rows.length
      ? new Set(
          (await db.commentLike.findMany({
            where: { userId: viewer.id, commentId: { in: rows.map((r) => r.id) } },
            select: { commentId: true },
          })).map((l) => l.commentId)
        )
      : new Set<string>();
    const staff = !!viewer && isStaff(viewer.role);

    const toDto = (r: CommentRow): CommentDTO => ({
      id: r.id,
      postId: r.postId,
      parentId: r.parentId,
      content: r.content,
      createdAt: r.createdAt.toISOString(),
      author: toAuthor(r.author),
      likesCount: r.likesCount,
      viewerLiked: liked.has(r.id),
      canEdit: !!viewer && (viewer.id === r.authorId || staff),
      canModerate: staff || canModerate,
      replies: [],
    });

    const byId = new Map<string, CommentDTO>();
    const roots: CommentDTO[] = [];
    for (const r of rows) byId.set(r.id, toDto(r));
    for (const r of rows) {
      const dto = byId.get(r.id)!;
      const parent = r.parentId ? byId.get(r.parentId) : undefined;
      if (parent) parent.replies.push(dto);
      else roots.push(dto);
    }
    return roots;
  } catch {
    return [];
  }
}

// ─── Spaces ──────────────────────────────────────────────────────────────────

type SpaceRow = Prisma.SpaceGetPayload<{ include: { _count: { select: { posts: true } } } }>;

async function serializeSpaces(rows: SpaceRow[], viewer: Viewer | null): Promise<SpaceDTO[]> {
  const ids = rows.map((r) => r.id);
  const [memberships, approvedCounts, pendingCounts] = await Promise.all([
    viewer && ids.length
      ? db.spaceMember.findMany({ where: { userId: viewer.id, spaceId: { in: ids } }, select: { spaceId: true, role: true, status: true } })
      : Promise.resolve([]),
    ids.length
      ? db.spaceMember.groupBy({ by: ["spaceId"], where: { spaceId: { in: ids }, status: "APPROVED" }, _count: { _all: true } })
      : Promise.resolve([]),
    ids.length
      ? db.spaceMember.groupBy({ by: ["spaceId"], where: { spaceId: { in: ids }, status: "PENDING" }, _count: { _all: true } })
      : Promise.resolve([]),
  ]);
  const mine = new Map(memberships.map((m) => [m.spaceId, m]));
  const approved = new Map(approvedCounts.map((c) => [c.spaceId, c._count._all]));
  const pending = new Map(pendingCounts.map((c) => [c.spaceId, c._count._all]));

  return rows.map((s) => {
    const m = mine.get(s.id) ?? null;
    const membership = m ? { role: m.role, status: m.status } : null;
    return {
      id: s.id,
      name: s.name,
      slug: s.slug,
      emoji: s.emoji,
      color: s.color,
      privacy: s.privacy as SpaceDTO["privacy"],
      isLocked: s.isLocked,
      description: s.description,
      sortOrder: s.sortOrder,
      memberCount: approved.get(s.id) ?? 0,
      postCount: s._count.posts,
      pendingCount: pending.get(s.id) ?? 0,
      createdAt: s.createdAt.toISOString(),
      viewerStatus: (m?.status as SpaceMemberStatus | undefined) ?? "NONE",
      viewerRole: (m?.status === "APPROVED" ? (m.role as SpaceRole) : null),
      canView: canViewSpace(s, membership, viewer),
      canPost: canPostInSpace(s, membership, viewer),
      canModerate: canModerateSpace(membership, viewer),
    };
  });
}

/** Spaces listed in the sidebar: PUBLIC + PRIVATE always; SECRET only for members/staff. */
export async function getSpaces(viewer: Viewer | null): Promise<SpaceDTO[]> {
  try {
    await getCommunity();
    const rows = await db.space.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: { _count: { select: { posts: true } } },
    });
    const spaces = await serializeSpaces(rows, viewer);
    const staff = !!viewer && isStaff(viewer.role);
    return spaces.filter((s) => s.privacy !== "SECRET" || staff || s.viewerStatus === "APPROVED");
  } catch {
    return [];
  }
}

export async function getSpaceBySlug(slug: string, viewer: Viewer | null): Promise<SpaceDTO | null> {
  try {
    const row = await db.space.findUnique({ where: { slug }, include: { _count: { select: { posts: true } } } });
    if (!row) return null;
    const [space] = await serializeSpaces([row], viewer);
    if (space.privacy === "SECRET" && !space.canView) return null;
    return space;
  } catch {
    return null;
  }
}

export async function getSpaceById(id: string, viewer: Viewer | null): Promise<SpaceDTO | null> {
  try {
    const row = await db.space.findUnique({ where: { id }, include: { _count: { select: { posts: true } } } });
    if (!row) return null;
    const [space] = await serializeSpaces([row], viewer);
    return space;
  } catch {
    return null;
  }
}

const memberSelect = {
  id: true, name: true, image: true, role: true, xp: true, username: true, headline: true, location: true, createdAt: true, lastSeenAt: true,
} satisfies Prisma.UserSelect;
type MemberRow = Prisma.UserGetPayload<{ select: typeof memberSelect }>;

function toMember(u: MemberRow): MemberDTO {
  return {
    id: u.id,
    name: u.name ?? "Member",
    image: u.image,
    role: u.role,
    xp: u.xp,
    level: levelForXp(u.xp).level,
    username: u.username,
    headline: u.headline,
    location: u.location,
    createdAt: u.createdAt.toISOString(),
    lastSeenAt: u.lastSeenAt ? u.lastSeenAt.toISOString() : null,
  };
}

export async function getSpaceMembers(spaceId: string, status: SpaceMemberStatus = "APPROVED", take = 100): Promise<MemberDTO[]> {
  try {
    const rows = await db.spaceMember.findMany({
      where: { spaceId, status },
      orderBy: [{ role: "desc" }, { createdAt: "asc" }],
      take,
      include: { user: { select: memberSelect } },
    });
    return rows.map((r) => ({ ...toMember(r.user), spaceRole: r.role as SpaceRole, spaceStatus: r.status as SpaceMemberStatus }));
  } catch {
    return [];
  }
}

export interface PendingRequest {
  id: string;
  createdAt: string;
  user: MemberDTO;
  space: { id: string; name: string; slug: string; emoji: string | null };
}

/** Pending join requests the viewer may act on (staff: all; moderators: their spaces). */
export async function getPendingRequests(viewer: Viewer | null): Promise<PendingRequest[]> {
  if (!viewer) return [];
  try {
    const moderated = await getModeratedSpaceIds(viewer);
    if (moderated !== "all" && moderated.size === 0) return [];
    const rows = await db.spaceMember.findMany({
      where: { status: "PENDING", ...(moderated === "all" ? {} : { spaceId: { in: Array.from(moderated) } }) },
      orderBy: { createdAt: "asc" },
      include: { user: { select: memberSelect }, space: { select: { id: true, name: true, slug: true, emoji: true } } },
    });
    return rows.map((r) => ({ id: r.id, createdAt: r.createdAt.toISOString(), user: toMember(r.user), space: r.space }));
  } catch {
    return [];
  }
}

// ─── Members & profiles ──────────────────────────────────────────────────────

export interface MembersQuery {
  q?: string | null;
  role?: string | null;
  sort?: "newest" | "points" | "name";
  page?: number;
  take?: number;
}

export async function getMembers(q: MembersQuery): Promise<{ members: MemberDTO[]; total: number; page: number; pages: number }> {
  const take = Math.min(60, Math.max(1, q.take ?? 24));
  const page = Math.max(1, q.page ?? 1);
  try {
    const where: Prisma.UserWhereInput = {};
    if (q.q) {
      where.OR = [
        { name: { contains: q.q, mode: "insensitive" } },
        { headline: { contains: q.q, mode: "insensitive" } },
        { username: { contains: q.q, mode: "insensitive" } },
      ];
    }
    if (q.role === "ADMIN" || q.role === "INSTRUCTOR" || q.role === "STUDENT") where.role = q.role;
    const orderBy: Prisma.UserOrderByWithRelationInput =
      q.sort === "points" ? { xp: "desc" } : q.sort === "name" ? { name: "asc" } : { createdAt: "desc" };
    const [rows, total] = await Promise.all([
      db.user.findMany({ where, orderBy, skip: (page - 1) * take, take, select: memberSelect }),
      db.user.count({ where }),
    ]);
    return { members: rows.map(toMember), total, page, pages: Math.max(1, Math.ceil(total / take)) };
  } catch {
    return { members: [], total: 0, page: 1, pages: 1 };
  }
}

export async function getProfile(userId: string, viewer: Viewer | null): Promise<ProfileDTO | null> {
  try {
    const u = await db.user.findUnique({
      where: { id: userId },
      select: { ...memberSelect, bio: true, website: true, coverColor: true, interests: true },
    });
    if (!u) return null;
    const [posts, comments, coursesCompleted, coursesEnrolled] = await Promise.all([
      db.post.count({ where: { authorId: userId } }),
      db.comment.count({ where: { authorId: userId } }),
      db.enrollment.count({ where: { userId, status: "COMPLETED" } }),
      db.enrollment.count({ where: { userId } }),
    ]);
    return {
      ...toMember(u),
      bio: u.bio,
      website: u.website,
      coverColor: u.coverColor,
      interests: u.interests,
      stats: { points: u.xp, posts, comments, coursesCompleted, coursesEnrolled },
      levelInfo: levelForXp(u.xp),
      isSelf: viewer?.id === userId,
    };
  } catch {
    return null;
  }
}

export interface UserCommentDTO {
  id: string;
  content: string;
  createdAt: string;
  post: { id: string; title: string | null; excerpt: string; spaceName: string | null };
}

export async function getUserComments(userId: string, take = 20): Promise<UserCommentDTO[]> {
  try {
    const rows = await db.comment.findMany({
      where: { authorId: userId },
      orderBy: { createdAt: "desc" },
      take,
      include: { post: { select: { id: true, title: true, content: true, space: { select: { name: true } } } } },
    });
    return rows.map((r) => ({
      id: r.id,
      content: r.content,
      createdAt: r.createdAt.toISOString(),
      post: { id: r.post.id, title: r.post.title, excerpt: r.post.content.slice(0, 100), spaceName: r.post.space?.name ?? null },
    }));
  } catch {
    return [];
  }
}

// ─── Leaderboard ─────────────────────────────────────────────────────────────

export async function getLeaderboard(kind: PeriodKind, take = 50, viewerId?: string | null): Promise<{ rows: LeaderboardRow[]; viewer: LeaderboardRow | null; period: string }> {
  const period = periodKey(kind);
  try {
    const entries = await db.leaderboardEntry.findMany({
      where: { period, points: { gt: 0 } },
      orderBy: [{ points: "desc" }, { updatedAt: "asc" }],
      take,
      include: { user: { select: authorSelect } },
    });
    const rows = entries.map((e, i) => ({ rank: i + 1, points: e.points, user: toAuthor(e.user) }));
    let viewerRow: LeaderboardRow | null = null;
    if (viewerId) {
      const inList = rows.find((r) => r.user.id === viewerId);
      if (inList) viewerRow = inList;
      else {
        const mine = await db.leaderboardEntry.findUnique({ where: { userId_period: { userId: viewerId, period } }, include: { user: { select: authorSelect } } });
        if (mine) {
          const ahead = await db.leaderboardEntry.count({ where: { period, points: { gt: mine.points } } });
          viewerRow = { rank: ahead + 1, points: mine.points, user: toAuthor(mine.user) };
        }
      }
    }
    return { rows, viewer: viewerRow, period };
  } catch {
    return { rows: [], viewer: null, period };
  }
}

// ─── Widgets ─────────────────────────────────────────────────────────────────

export async function getTrendingTags(limit = 8): Promise<{ tag: string; count: number }[]> {
  try {
    const rows = await db.post.findMany({
      where: { createdAt: { gte: new Date(Date.now() - 30 * 86400000) }, lessonId: null },
      select: { hashtags: true },
      orderBy: { createdAt: "desc" },
      take: 500,
    });
    const counts = new Map<string, number>();
    for (const r of rows) for (const t of r.hashtags) counts.set(t, (counts.get(t) ?? 0) + 1);
    return Array.from(counts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
      .slice(0, limit);
  } catch {
    return [];
  }
}

export async function getCommunityStats(): Promise<{ members: number; posts: number; online: number }> {
  try {
    const [members, posts, online] = await Promise.all([
      db.user.count(),
      db.post.count({ where: { lessonId: null } }),
      db.user.count({ where: { lastSeenAt: { gte: new Date(Date.now() - 10 * 60000) } } }),
    ]);
    return { members, posts, online };
  } catch {
    return { members: 0, posts: 0, online: 0 };
  }
}

/** Updates lastSeenAt at most every 5 minutes. Fire-and-forget. */
export async function touchLastSeen(userId: string) {
  try {
    await db.user.updateMany({
      where: { id: userId, OR: [{ lastSeenAt: null }, { lastSeenAt: { lt: new Date(Date.now() - 5 * 60000) } }] },
      data: { lastSeenAt: new Date() },
    });
  } catch {
    /* ignore */
  }
}

// ─── Messaging ───────────────────────────────────────────────────────────────

export async function getConversations(userId: string): Promise<ConversationDTO[]> {
  try {
    const mine = await db.conversationParticipant.findMany({
      where: { userId },
      include: {
        conversation: {
          include: {
            participants: { include: { user: { select: { id: true, name: true, image: true, role: true, lastSeenAt: true } } } },
          },
        },
      },
    });
    const items = await Promise.all(
      mine.map(async (p) => {
        const other = p.conversation.participants.find((x) => x.userId !== userId)?.user;
        const unreadCount = await db.message.count({
          where: {
            conversationId: p.conversationId,
            senderId: { not: userId },
            ...(p.lastReadAt ? { createdAt: { gt: p.lastReadAt } } : {}),
          },
        });
        return {
          id: p.conversationId,
          other: {
            id: other?.id ?? "",
            name: other?.name ?? "Member",
            image: other?.image ?? null,
            role: other?.role ?? "STUDENT",
            lastSeenAt: other?.lastSeenAt ? other.lastSeenAt.toISOString() : null,
          },
          lastMessageAt: p.conversation.lastMessageAt ? p.conversation.lastMessageAt.toISOString() : null,
          lastMessagePreview: p.conversation.lastMessagePreview,
          unreadCount,
        } satisfies ConversationDTO;
      })
    );
    return items.sort((a, b) => (b.lastMessageAt ?? "").localeCompare(a.lastMessageAt ?? ""));
  } catch {
    return [];
  }
}

export async function getUnreadMessagesCount(userId: string): Promise<number> {
  try {
    const mine = await db.conversationParticipant.findMany({ where: { userId }, select: { conversationId: true, lastReadAt: true } });
    if (mine.length === 0) return 0;
    const counts = await Promise.all(
      mine.map((p) =>
        db.message.count({
          where: { conversationId: p.conversationId, senderId: { not: userId }, ...(p.lastReadAt ? { createdAt: { gt: p.lastReadAt } } : {}) },
        })
      )
    );
    return counts.reduce((a, b) => a + b, 0);
  } catch {
    return 0;
  }
}

export function toMessage(m: { id: string; conversationId: string; senderId: string; content: string; mediaUrl: string | null; createdAt: Date }): MessageDTO {
  return { id: m.id, conversationId: m.conversationId, senderId: m.senderId, content: m.content, mediaUrl: m.mediaUrl, createdAt: m.createdAt.toISOString() };
}

export async function getConversation(conversationId: string, userId: string): Promise<{ conversation: ConversationDTO; messages: MessageDTO[] } | null> {
  try {
    const list = await getConversations(userId);
    const conversation = list.find((c) => c.id === conversationId);
    if (!conversation) return null;
    const messages = await db.message.findMany({ where: { conversationId }, orderBy: { createdAt: "asc" }, take: 200 });
    return { conversation, messages: messages.map(toMessage) };
  } catch {
    return null;
  }
}

// ─── Notifications ───────────────────────────────────────────────────────────

export async function getNotifications(userId: string, take = 30): Promise<NotificationDTO[]> {
  try {
    const rows = await db.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take,
      include: { actor: { select: { id: true, name: true, image: true } } },
    });
    return rows.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      link: n.link,
      isRead: n.isRead,
      createdAt: n.createdAt.toISOString(),
      actor: n.actor ? { id: n.actor.id, name: n.actor.name ?? "Member", image: n.actor.image } : null,
    }));
  } catch {
    return [];
  }
}

export async function getUnreadNotificationsCount(userId: string): Promise<number> {
  try {
    return await db.notification.count({ where: { userId, isRead: false } });
  } catch {
    return 0;
  }
}

// ─── Search ──────────────────────────────────────────────────────────────────

export interface SearchResults {
  posts: PostDTO[];
  members: MemberDTO[];
  spaces: SpaceDTO[];
  courses: { id: string; slug: string; title: string; description: string | null; category: string | null }[];
}

export async function searchCommunity(qRaw: string, viewer: Viewer | null): Promise<SearchResults> {
  const q = qRaw.trim();
  if (q.length < 2) return { posts: [], members: [], spaces: [], courses: [] };
  try {
    const visible = await getVisibleSpaceIds(viewer);
    const [postRows, memberRows, spaceRows, courses] = await Promise.all([
      db.post.findMany({
        where: {
          spaceId: { in: visible },
          OR: [{ content: { contains: q, mode: "insensitive" } }, { title: { contains: q, mode: "insensitive" } }, { hashtags: { has: q.replace(/^#/, "").toLowerCase() } }],
        },
        orderBy: { createdAt: "desc" },
        take: 20,
        include: postInclude,
      }),
      db.user.findMany({
        where: { OR: [{ name: { contains: q, mode: "insensitive" } }, { headline: { contains: q, mode: "insensitive" } }, { username: { contains: q, mode: "insensitive" } }] },
        take: 12,
        select: memberSelect,
      }),
      db.space.findMany({
        where: { OR: [{ name: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }] },
        include: { _count: { select: { posts: true } } },
        take: 10,
      }),
      db.course.findMany({
        where: { isPublished: true, OR: [{ title: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }] },
        take: 8,
        select: { id: true, slug: true, title: true, description: true, category: true },
      }),
    ]);
    const spaces = (await serializeSpaces(spaceRows, viewer)).filter((s) => s.privacy !== "SECRET" || s.canView);
    return { posts: await serializePosts(postRows, viewer), members: memberRows.map(toMember), spaces, courses };
  } catch {
    return { posts: [], members: [], spaces: [], courses: [] };
  }
}
