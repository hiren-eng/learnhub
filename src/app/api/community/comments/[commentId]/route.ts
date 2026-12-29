import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getModeratedSpaceIds, isStaff, requireViewer, type Viewer } from "@/lib/community-access";
import { extractMentionIds } from "@/lib/text";

type Params = { params: Promise<{ commentId: string }> };

async function loadWithPerms(commentId: string, viewer: Viewer) {
  const comment = await db.comment.findUnique({ where: { id: commentId }, include: { post: { select: { id: true, spaceId: true } } } });
  if (!comment) return null;
  const staff = isStaff(viewer.role);
  const moderated = await getModeratedSpaceIds(viewer);
  const canModerate = staff || (moderated !== "all" && !!comment.post.spaceId && moderated.has(comment.post.spaceId));
  return { comment, canEdit: comment.authorId === viewer.id || staff, canModerate };
}

const schema = z.object({ content: z.string().trim().min(1).max(4000) });

export async function PATCH(req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const { commentId } = await params;
  const loaded = await loadWithPerms(commentId, viewer);
  if (!loaded) return NextResponse.json({ error: "Comment not found." }, { status: 404 });
  if (!loaded.canEdit) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  try {
    const { content } = schema.parse(await req.json());
    const updated = await db.comment.update({ where: { id: commentId }, data: { content, mentionIds: extractMentionIds(content) } });
    return NextResponse.json({ id: updated.id, content: updated.content });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const { commentId } = await params;
  const loaded = await loadWithPerms(commentId, viewer);
  if (!loaded) return NextResponse.json({ error: "Comment not found." }, { status: 404 });
  if (!loaded.canEdit && !loaded.canModerate) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  const replies = await db.comment.deleteMany({ where: { parentId: commentId } });
  await db.comment.delete({ where: { id: commentId } });
  await db.post.update({ where: { id: loaded.comment.postId }, data: { commentsCount: { decrement: 1 + replies.count } } });
  return NextResponse.json({ success: true, removed: 1 + replies.count });
}
