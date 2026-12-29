import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireViewer } from "@/lib/community-access";
import { toMessage } from "@/lib/community";
import { notify } from "@/lib/notify";
import { excerpt } from "@/lib/text";

type Params = { params: Promise<{ conversationId: string }> };

async function participant(conversationId: string, userId: string) {
  return db.conversationParticipant.findUnique({ where: { conversationId_userId: { conversationId, userId } } });
}

export async function GET(req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const { conversationId } = await params;
  const me = await participant(conversationId, viewer.id);
  if (!me) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });

  const after = new URL(req.url).searchParams.get("after");
  const messages = await db.message.findMany({
    where: { conversationId, ...(after ? { createdAt: { gt: new Date(after) } } : {}) },
    orderBy: { createdAt: "asc" },
    take: 200,
  });
  await db.conversationParticipant.update({ where: { id: me.id }, data: { lastReadAt: new Date() } });
  return NextResponse.json({ messages: messages.map(toMessage) });
}

const schema = z.object({ content: z.string().trim().min(1).max(4000), mediaUrl: z.string().max(500).optional().nullable() });

export async function POST(req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const { conversationId } = await params;
  const me = await participant(conversationId, viewer.id);
  if (!me) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });

  try {
    const body = schema.parse(await req.json());
    const now = new Date();
    const [message] = await db.$transaction([
      db.message.create({ data: { conversationId, senderId: viewer.id, content: body.content, mediaUrl: body.mediaUrl ?? null } }),
      db.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: now, lastMessagePreview: excerpt(body.content, 80) } }),
      db.conversationParticipant.update({ where: { id: me.id }, data: { lastReadAt: now } }),
    ]);

    // Notify the other participants once per unread burst (avoid one notification per message).
    const others = await db.conversationParticipant.findMany({ where: { conversationId, userId: { not: viewer.id } }, select: { userId: true } });
    const link = `/community/messages/${conversationId}`;
    await Promise.all(
      others.map(async ({ userId }) => {
        const pending = await db.notification.findFirst({ where: { userId, type: "MESSAGE", link, isRead: false }, select: { id: true } });
        if (pending) return;
        await notify({ userId, actorId: viewer.id, type: "MESSAGE", title: `New message from ${viewer.name}`, body: excerpt(body.content, 100), link });
      })
    );
    return NextResponse.json(toMessage(message), { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
