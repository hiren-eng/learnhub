"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BellOff, CheckCheck } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import type { NotificationDTO } from "@/lib/community-types";
import { initials } from "@/lib/utils";
import { EmptyState } from "./EmptyState";
import { notificationIcon } from "./NotificationBell";
import { TimeAgo } from "./TimeAgo";
import styles from "./NotificationList.module.css";

export function NotificationList({ initial }: { initial: NotificationDTO[] }) {
  const router = useRouter();
  const [items, setItems] = useState<NotificationDTO[]>(initial);
  const [busy, setBusy] = useState(false);
  const unread = items.filter((n) => !n.isRead).length;

  const markRead = async (ids: string[] | null) => {
    const set = ids ? new Set(ids) : null;
    setItems((prev) => prev.map((n) => (set === null || set.has(n.id) ? { ...n, isRead: true } : n)));
    try {
      await fetch("/api/community/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ids ? { ids } : {}),
      });
    } catch {
      /* optimistic */
    }
  };

  const open = async (n: NotificationDTO) => {
    if (!n.isRead) await markRead([n.id]);
    if (n.link) router.push(n.link);
  };

  const markAll = async () => {
    setBusy(true);
    await markRead(null);
    setBusy(false);
    router.refresh();
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <div>
          <p className={styles.eyebrow}>Community</p>
          <h1 className={styles.title}>Notifications</h1>
          <p className={styles.subtitle}>{unread > 0 ? `${unread} unread` : "You're all caught up."}</p>
        </div>
        {unread > 0 && (
          <button type="button" className={styles.markAll} onClick={markAll} disabled={busy}>
            <CheckCheck />
            Mark all as read
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<BellOff />}
          title="No notifications yet"
          hint="When someone comments on your posts, mentions you, or messages you, it shows up here."
        />
      ) : (
        <ul className={styles.list}>
          {items.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                className={[styles.item, n.isRead ? "" : styles.unread].join(" ")}
                onClick={() => open(n)}
              >
                {n.actor ? (
                  <Avatar src={n.actor.image ?? undefined} initials={initials(n.actor.name)} size="md" />
                ) : (
                  <span className={styles.typeIcon}>{notificationIcon(n.type)}</span>
                )}
                <span className={styles.body}>
                  <span className={styles.itemTitle}>{n.title}</span>
                  {n.body && <span className={styles.itemText}>{n.body}</span>}
                </span>
                <TimeAgo date={n.createdAt} className={styles.time} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
