import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireViewer } from "@/lib/community-access";
import { getPostById } from "@/lib/community";

type Params = { params: Promise<{ postId: string }> };

export async function POST(_req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const { postId } = await params;
  const post = await getPostById(postId, viewer);
  if (!post) return NextResponse.json({ error: "Post not found." }, { status: 404 });

  const existing = await db.bookmark.findUnique({ where: { userId_postId: { userId: viewer.id, postId } } });
  if (existing) {
    await db.bookmark.delete({ where: { id: existing.id } });
    return NextResponse.json({ bookmarked: false });
  }
  await db.bookmark.create({ data: { userId: viewer.id, postId } });
  return NextResponse.json({ bookmarked: true });
}
