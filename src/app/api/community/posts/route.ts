import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { canPostInSpace, getMembership, isStaff, requireViewer } from "@/lib/community-access";
import { getCommunity, getFeed, getPostById } from "@/lib/community";
import { awardPoints, POINTS } from "@/lib/gamification";
import { notifyMany } from "@/lib/notify";
import { excerpt, extractHashtags, extractMentionIds } from "@/lib/text";
import type { FeedFilter } from "@/lib/community-types";

const FILTERS: FeedFilter[] = ["latest", "top", "pinned", "mine", "bookmarked"];

export async function GET(req: Request) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const url = new URL(req.url);
  const filterParam = url.searchParams.get("filter") as FeedFilter | null;
  const page = await getFeed({
    viewer,
    spaceId: url.searchParams.get("spaceId"),
    lessonId: url.searchParams.get("lessonId"),
    authorId: url.searchParams.get("authorId"),
    tag: url.searchParams.get("tag"),
    filter: filterParam && FILTERS.includes(filterParam) ? filterParam : "latest",
    cursor: Number(url.searchParams.get("cursor") ?? 0) || 0,
    take: Number(url.searchParams.get("take") ?? 0) || undefined,
  });
  return NextResponse.json(page);
}

const mediaUrl = z.string().max(500).refine((u) => u.startsWith("/api/uploads/") || /^https?:\/\//.test(u), "Invalid media URL");

const createSchema = z.object({
  spaceId: z.string().length(24).optional().nullable(),
  lessonId: z.string().length(24).optional().nullable(),
  title: z.string().trim().max(160).optional().nullable(),
  content: z.string().trim().min(1).max(8000),
  mediaUrls: z.array(mediaUrl).max(6).optional(),
  poll: z
    .object({
      question: z.string().trim().max(200).optional().nullable(),
      options: z.array(z.string().trim().min(1).max(80)).min(2).max(6),
      closesAt: z.string().datetime().optional().nullable(),
    })
    .optional()
    .nullable(),
});

export async function POST(req: Request) {
  const { viewer, error } = await requireViewer();
  if (error) return error;

  let body: z.infer<typeof createSchema>;
  try {
    body = createSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const community = await getCommunity();
  let spaceId: string | null = null;
  let lessonId: string | null = null;

  if (body.lessonId) {
    const lesson = await db.lesson.findUnique({ where: { id: body.lessonId }, include: { chapter: { select: { courseId: true } } } });
    if (!lesson) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
    if (!isStaff(viewer.role)) {
      const enrolled = await db.enrollment.findUnique({ where: { userId_courseId: { userId: viewer.id, courseId: lesson.chapter.courseId } } });
      if (!enrolled && !lesson.isFree) return NextResponse.json({ error: "Enrol in the course to join the discussion." }, { status: 403 });
    }
    lessonId = lesson.id;
  } else {
    const space = body.spaceId
      ? await db.space.findUnique({ where: { id: body.spaceId } })
      : await db.space.findFirst({ where: { communityId: community.id }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
    if (!space) return NextResponse.json({ error: "Space not found." }, { status: 404 });
    const membership = await getMembership(space.id, viewer.id);
    if (!canPostInSpace(space, membership, viewer)) {
      return NextResponse.json({ error: space.isLocked ? "Only moderators can post in this space." : "You can't post in this space." }, { status: 403 });
    }
    spaceId = space.id;
  }

  const mediaUrls = body.mediaUrls ?? [];
  const hasVideo = mediaUrls.some((u) => /\.(mp4|webm|mov)(\?|$)/i.test(u));
  const type = body.poll ? "POLL" : hasVideo ? "VIDEO" : mediaUrls.length ? "IMAGE" : "TEXT";
  const hashtags = extractHashtags(`${body.title ?? ""} ${body.content}`);
  const mentionIds = extractMentionIds(body.content);

  const post = await db.post.create({
    data: {
      authorId: viewer.id,
      communityId: community.id,
      spaceId,
      lessonId,
      type,
      title: body.title || null,
      content: body.content,
      mediaUrls,
      hashtags,
      mentionIds,
      ...(body.poll
        ? {
            poll: {
              create: {
                question: body.poll.question || body.title || excerpt(body.content, 120),
                closesAt: body.poll.closesAt ? new Date(body.poll.closesAt) : null,
                options: { create: body.poll.options.map((text, i) => ({ text, position: i })) },
              },
            },
          }
        : {}),
    },
  });

  await awardPoints(viewer.id, POINTS.POST, "POST", post.id);
  if (mentionIds.length) {
    await notifyMany(mentionIds, {
      actorId: viewer.id,
      type: "MENTION",
      title: `${viewer.name} mentioned you`,
      body: excerpt(body.content, 100),
      link: `/community/post/${post.id}`,
    });
  }

  const dto = await getPostById(post.id, viewer);
  return NextResponse.json(dto, { status: 201 });
}
