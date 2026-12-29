import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireViewer } from "@/lib/community-access";
import { getPostById } from "@/lib/community";
import { extractHashtags, extractMentionIds } from "@/lib/text";

type Params = { params: Promise<{ postId: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const { postId } = await params;
  const post = await getPostById(postId, viewer);
  if (!post) return NextResponse.json({ error: "Post not found." }, { status: 404 });
  return NextResponse.json(post);
}

const patchSchema = z.object({
  title: z.string().trim().max(160).nullable().optional(),
  content: z.string().trim().min(1).max(8000).optional(),
  isPinned: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const { postId } = await params;
  const post = await getPostById(postId, viewer);
  if (!post) return NextResponse.json({ error: "Post not found." }, { status: 404 });

  let body: z.infer<typeof patchSchema>;
  try {
    body = patchSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const wantsContentEdit = body.content !== undefined || body.title !== undefined;
  if (wantsContentEdit && !post.canEdit) return NextResponse.json({ error: "You can only edit your own posts." }, { status: 403 });
  if (body.isPinned !== undefined && !post.canModerate) return NextResponse.json({ error: "Only moderators can pin posts." }, { status: 403 });

  const data: Record<string, unknown> = {};
  if (body.title !== undefined) data.title = body.title || null;
  if (body.content !== undefined) {
    data.content = body.content;
    data.hashtags = extractHashtags(`${body.title ?? post.title ?? ""} ${body.content}`);
    data.mentionIds = extractMentionIds(body.content);
  }
  if (body.isPinned !== undefined) data.isPinned = body.isPinned;

  await db.post.update({ where: { id: postId }, data });
  return NextResponse.json(await getPostById(postId, viewer));
}

async function deletePostDeep(postId: string) {
  // Replies reference their parent with NoAction, so delete them first.
  await db.comment.deleteMany({ where: { postId, parentId: { not: null } } });
  await db.comment.deleteMany({ where: { postId } });
  await db.post.delete({ where: { id: postId } });
}

export async function DELETE(_req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const { postId } = await params;
  const post = await getPostById(postId, viewer);
  if (!post) return NextResponse.json({ error: "Post not found." }, { status: 404 });
  if (!post.canEdit && !post.canModerate) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  await deletePostDeep(postId);
  return NextResponse.json({ success: true });
}
