import { db } from "@/lib/db";
import type { NotificationType } from "@prisma/client";

interface NotifyInput {
  userId: string;
  actorId?: string | null;
  type: NotificationType;
  title: string;
  body: string;
  link?: string | null;
}

// Creates an in-app notification. Skips self-notifications and never throws.
// Real-time push (Pusher) plugs in here — see FRONTEND.md §11.
export async function notify(input: NotifyInput) {
  if (!input.userId || input.userId === input.actorId) return;
  try {
    await db.notification.create({
      data: {
        userId: input.userId,
        actorId: input.actorId ?? null,
        type: input.type,
        title: input.title,
        body: input.body,
        link: input.link ?? null,
      },
    });
  } catch (err) {
    console.error("[notify] failed:", (err as Error).message);
  }
}

export async function notifyMany(userIds: string[], input: Omit<NotifyInput, "userId">) {
  const unique = Array.from(new Set(userIds)).filter((id) => id && id !== input.actorId);
  await Promise.all(unique.map((userId) => notify({ ...input, userId })));
}
