import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireViewer } from "@/lib/community-access";
import { getConversations, getUnreadMessagesCount } from "@/lib/community";

export async function GET() {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const [conversations, unread] = await Promise.all([getConversations(viewer.id), getUnreadMessagesCount(viewer.id)]);
  return NextResponse.json({ conversations, unread });
}

const schema = z.object({ userId: z.string().length(24) });

/** Find-or-create a 1-to-1 conversation with another member. */
export async function POST(req: Request) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  try {
    const { userId } = schema.parse(await req.json());
    if (userId === viewer.id) return NextResponse.json({ error: "You can't message yourself." }, { status: 400 });
    const other = await db.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!other) return NextResponse.json({ error: "Member not found." }, { status: 404 });

    const mine = await db.conversationParticipant.findMany({ where: { userId: viewer.id }, select: { conversationId: true } });
    const existing = mine.length
      ? await db.conversationParticipant.findFirst({
          where: { userId, conversationId: { in: mine.map((m) => m.conversationId) }, conversation: { isGroup: false } },
          select: { conversationId: true },
        })
      : null;
    if (existing) return NextResponse.json({ id: existing.conversationId, created: false });

    const conversation = await db.conversation.create({
      data: { participants: { create: [{ userId: viewer.id, lastReadAt: new Date() }, { userId }] } },
    });
    return NextResponse.json({ id: conversation.id, created: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
