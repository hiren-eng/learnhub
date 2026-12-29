import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireViewer } from "@/lib/community-access";
import { getPostById } from "@/lib/community";
import { awardPoints, POINTS } from "@/lib/gamification";
import { notify } from "@/lib/notify";
import { excerpt } from "@/lib/text";
import { REACTION_META, REACTION_TYPES } from "@/lib/community-types";

const schema = z.object({ type: z.enum(REACTION_TYPES as [string, ...string[]]).default("LIKE") });
type Params = { params: Promise<{ postId: string }> };

export async function POST(req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const { postId } = await params;
  const post = await getPostById(postId, viewer);
  if (!post) return NextResponse.json({ error: "Post not found." }, { status: 404 });

  let type: (typeof REACTION_TYPES)[number];
  try {
    type = schema.parse(await req.json().catch(() => ({}))).type as (typeof REACTION_TYPES)[number];
  } catch {
    return NextResponse.json({ error: "Invalid reaction." }, { status: 400 });
  }

  const existing = await db.reaction.findUnique({ where: { userId_postId: { userId: viewer.id, postId } } });
  if (existing && existing.type === type) {
    await db.$transaction([
      db.reaction.delete({ where: { id: existing.id } }),
      db.post.update({ where: { id: postId }, data: { reactionsCount: { decrement: 1 } } }),
    ]);
    await awardPoints(post.author.id, -POINTS.REACTION_RECEIVED, "REACTION_REMOVED", postId);
  } else if (existing) {
    await db.reaction.update({ where: { id: existing.id }, data: { type } });
  } else {
    await db.$transaction([
      db.reaction.create({ data: { userId: viewer.id, postId, type } }),
      db.post.update({ where: { id: postId }, data: { reactionsCount: { increment: 1 } } }),
    ]);
    await awardPoints(post.author.id, POINTS.REACTION_RECEIVED, "REACTION_RECEIVED", postId);
    await notify({
      userId: post.author.id,
      actorId: viewer.id,
      type: "REACTION",
      title: `${viewer.name} reacted ${REACTION_META[type].emoji} to your post`,
      body: excerpt(post.title || post.content, 100),
      link: `/community/post/${postId}`,
    });
  }

  const updated = await getPostById(postId, viewer);
  return NextResponse.json({
    viewerReaction: updated?.viewerReaction ?? null,
    reactionsCount: updated?.reactionsCount ?? 0,
    reactions: updated?.reactions ?? [],
  });
}
