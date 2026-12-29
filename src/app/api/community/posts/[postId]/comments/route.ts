import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getMembership, requireViewer } from "@/lib/community-access";
import { getComments, getPostById, toAuthor, authorSelect } from "@/lib/community";
import { awardPoints, POINTS } from "@/lib/gamification";
import { notify, notifyMany } from "@/lib/notify";
import { excerpt, extractMentionIds } from "@/lib/text";
import type { CommentDTO } from "@/lib/community-types";

type Params = { params: Promise<{ postId: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const { postId } = await params;
  const post = await getPostById(postId, viewer);
  if (!post) return NextResponse.json({ error: "Post not found." }, { status: 404 });
  return NextResponse.json(await getComments(postId, viewer, post.canModerate));
}

const schema = z.object({
  content: z.string().trim().min(1).max(4000),
  parentId: z.string().length(24).optional().nullable(),
});

export async function POST(req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const { postId } = await params;
  const post = await getPostById(postId, viewer);
  if (!post) return NextResponse.json({ error: "Post not found." }, { status: 404 });

  if (post.space) {
    const membership = await getMembership(post.space.id, viewer.id);
    if (membership?.status === "BLOCKED") return NextResponse.json({ error: "You are blocked in this space." }, { status: 403 });
  }

  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  let parentAuthorId: string | null = null;
  let parentId: string | null = null;
  if (body.parentId) {
    const parent = await db.comment.findUnique({ where: { id: body.parentId }, select: { id: true, postId: true, parentId: true, authorId: true } });
    if (!parent || parent.postId !== postId) return NextResponse.json({ error: "Parent comment not found." }, { status: 404 });
    // Keep threads one level deep: replying to a reply attaches to its root.
    parentId = parent.parentId ?? parent.id;
    parentAuthorId = parent.authorId;
  }

  const mentionIds = extractMentionIds(body.content);
  const [comment] = await db.$transaction([
    db.comment.create({
      data: { postId, authorId: viewer.id, parentId, content: body.content, mentionIds },
      include: { author: { select: authorSelect } },
    }),
    db.post.update({ where: { id: postId }, data: { commentsCount: { increment: 1 } } }),
  ]);

  await awardPoints(viewer.id, POINTS.COMMENT, "COMMENT", comment.id);
  const link = `/community/post/${postId}#comment-${comment.id}`;
  if (parentAuthorId) {
    await notify({ userId: parentAuthorId, actorId: viewer.id, type: "REPLY", title: `${viewer.name} replied to your comment`, body: excerpt(body.content, 100), link });
  }
  if (post.author.id !== parentAuthorId) {
    await notify({ userId: post.author.id, actorId: viewer.id, type: "COMMENT", title: `${viewer.name} commented on your post`, body: excerpt(body.content, 100), link });
  }
  if (mentionIds.length) {
    await notifyMany(mentionIds.filter((id) => id !== post.author.id && id !== parentAuthorId), {
      actorId: viewer.id, type: "MENTION", title: `${viewer.name} mentioned you in a comment`, body: excerpt(body.content, 100), link,
    });
  }

  const dto: CommentDTO = {
    id: comment.id,
    postId,
    parentId,
    content: comment.content,
    createdAt: comment.createdAt.toISOString(),
    author: toAuthor(comment.author),
    likesCount: 0,
    viewerLiked: false,
    canEdit: true,
    canModerate: post.canModerate,
    replies: [],
  };
  return NextResponse.json(dto, { status: 201 });
}
