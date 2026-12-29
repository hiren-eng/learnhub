import { NextResponse } from "next/server";
import { requireViewer } from "@/lib/community-access";
import { getNotifications, getUnreadMessagesCount, getUnreadNotificationsCount } from "@/lib/community";

export async function GET(req: Request) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const take = Number(new URL(req.url).searchParams.get("take") ?? 30) || 30;
  const [notifications, unread, unreadMessages] = await Promise.all([
    getNotifications(viewer.id, Math.min(100, take)),
    getUnreadNotificationsCount(viewer.id),
    getUnreadMessagesCount(viewer.id),
  ]);
  return NextResponse.json({ notifications, unread, unreadMessages });
}
