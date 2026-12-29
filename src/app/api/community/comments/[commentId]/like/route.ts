import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireViewer } from "@/lib/community-access";

type Params = { params: Promise<{ commentId: string }> };

export async function POST(_req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const { commentId } = await params;
  const comment = await db.comment.findUnique({ where: { id: commentId }, select: { id: true } });
  if (!comment) return NextResponse.json({ error: "Comment not found." }, { status: 404 });

  const existing = await db.commentLike.findUnique({ where: { userId_commentId: { userId: viewer.id, commentId } } });
  if (existing) {
    const [, updated] = await db.$transaction([
      db.commentLike.delete({ where: { id: existing.id } }),
      db.comment.update({ where: { id: commentId }, data: { likesCount: { decrement: 1 } } }),
    ]);
    return NextResponse.json({ liked: false, likesCount: Math.max(0, updated.likesCount) });
  }
  const [, updated] = await db.$transaction([
    db.commentLike.create({ data: { userId: viewer.id, commentId } }),
    db.comment.update({ where: { id: commentId }, data: { likesCount: { increment: 1 } } }),
  ]);
  return NextResponse.json({ liked: true, likesCount: updated.likesCount });
}
