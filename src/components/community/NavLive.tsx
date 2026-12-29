"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { usePolling } from "@/hooks/usePolling";
import type { NotificationDTO } from "@/lib/community-types";
import { MessagesIcon } from "./MessagesIcon";
import { NotificationBell } from "./NotificationBell";
import styles from "./NavLive.module.css";

interface Payload {
  notifications: NotificationDTO[];
  unread: number;
  unreadMessages: number;
}

/** One poll feeds both the messages badge and the notification bell (FRONTEND.md §11). */
export function NavLive() {
  const [data, setData] = useState<Payload>({ notifications: [], unread: 0, unreadMessages: 0 });
  const pathname = usePathname();

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/community/notifications?take=8", { cache: "no-store" });
      if (!res.ok) return;
      const json: Payload = await res.json();
      setData(json);
    } catch {
      /* offline — keep last state */
    }
  }, []);

  usePolling(load, 30_000);

  // Route changes (opening a thread, reading a post) change unread counts.
  useEffect(() => {
    const timer = setTimeout(() => { void load(); }, 0);
    return () => clearTimeout(timer);
  }, [pathname, load]);

  const onRead = (ids: string[] | null) => {
    setData((prev) => {
      const set = ids ? new Set(ids) : null;
      const notifications = prev.notifications.map((n) => (set === null || set.has(n.id) ? { ...n, isRead: true } : n));
      const marked = set === null ? prev.unread : prev.notifications.filter((n) => !n.isRead && set.has(n.id)).length;
      return { ...prev, notifications, unread: Math.max(0, prev.unread - marked) };
    });
  };

  return (
    <div className={styles.group}>
      <MessagesIcon unread={data.unreadMessages} />
      <NotificationBell notifications={data.notifications} unread={data.unread} onRead={onRead} />
    </div>
  );
}
