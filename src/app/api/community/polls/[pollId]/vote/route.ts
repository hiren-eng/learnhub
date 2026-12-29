import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireViewer } from "@/lib/community-access";
import { getPostById } from "@/lib/community";
import { awardPoints, POINTS } from "@/lib/gamification";

const schema = z.object({ optionId: z.string().length(24) });
type Params = { params: Promise<{ pollId: string }> };

export async function POST(req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const { pollId } = await params;

  let optionId: string;
  try {
    optionId = schema.parse(await req.json()).optionId;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const poll = await db.poll.findUnique({ where: { id: pollId }, include: { options: true } });
  if (!poll) return NextResponse.json({ error: "Poll not found." }, { status: 404 });
  if (poll.closesAt && poll.closesAt.getTime() < Date.now()) return NextResponse.json({ error: "This poll is closed." }, { status: 400 });
  if (!poll.options.some((o) => o.id === optionId)) return NextResponse.json({ error: "Option not found." }, { status: 404 });

  // Visibility check via the parent post.
  const post = await getPostById(poll.postId, viewer);
  if (!post) return NextResponse.json({ error: "Post not found." }, { status: 404 });

  const existing = await db.pollVote.findUnique({ where: { pollId_userId: { pollId, userId: viewer.id } } });
  if (existing && existing.optionId !== optionId) {
    await db.$transaction([
      db.pollVote.update({ where: { id: existing.id }, data: { optionId } }),
      db.pollOption.update({ where: { id: existing.optionId }, data: { votesCount: { decrement: 1 } } }),
      db.pollOption.update({ where: { id: optionId }, data: { votesCount: { increment: 1 } } }),
    ]);
  } else if (!existing) {
    await db.$transaction([
      db.pollVote.create({ data: { pollId, optionId, userId: viewer.id } }),
      db.pollOption.update({ where: { id: optionId }, data: { votesCount: { increment: 1 } } }),
    ]);
    await awardPoints(viewer.id, POINTS.POLL_VOTE, "POLL_VOTE", pollId);
  }

  const updated = await getPostById(poll.postId, viewer);
  return NextResponse.json(updated?.poll ?? null);
}
