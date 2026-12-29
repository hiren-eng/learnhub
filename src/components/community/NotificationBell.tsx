"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  AtSign, Bell, CheckCircle2, CornerDownRight, Heart, Mail, MessageCircle, PartyPopper, UserPlus,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import type { NotificationDTO } from "@/lib/community-types";
import { initials } from "@/lib/utils";
import { TimeAgo } from "./TimeAgo";
import styles from "./NavLive.module.css";

export function notificationIcon(type: string) {
  switch (type) {
    case "COMMENT": return <MessageCircle />;
    case "REPLY": return <CornerDownRight />;
    case "REACTION": return <Heart />;
    case "MENTION": return <AtSign />;
    case "MESSAGE": return <Mail />;
    case "SPACE_REQUEST": return <UserPlus />;
    case "SPACE_APPROVED": return <CheckCircle2 />;
    case "WELCOME": return <PartyPopper />;
    default: return <Bell />;
  }
}

interface Props {
  notifications: NotificationDTO[];
  unread: number;
  onRead: (ids: string[] | null) => void; // null = all
}

export function NotificationBell({ notifications, unread, onRead }: Props) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onClick); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const markRead = async (ids: string[] | null) => {
    onRead(ids);
    try {
      await fetch("/api/community/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ids ? { ids } : {}),
      });
    } catch {
      /* optimistic — ignore */
    }
  };

  const openItem = async (n: NotificationDTO) => {
    if (!n.isRead) await markRead([n.id]);
    setOpen(false);
    if (n.link) router.push(n.link);
  };

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        type="button"
        className={[styles.iconBtn, open ? styles.iconActive : ""].join(" ")}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="menu"
        title="Notifications"
        onClick={() => setOpen((v) => !v)}
      >
        <Bell />
        {unread > 0 && <span className={styles.badge} aria-hidden />}
      </button>

      {open && (
        <div className={styles.panel} role="menu" aria-label="Notifications">
          <div className={styles.panelHead}>
            <span className={styles.panelTitle}>Notifications</span>
            {unread > 0 && (
              <button type="button" className={styles.panelAction} onClick={() => markRead(null)}>
                Mark all read
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className={styles.panelEmpty}>You&apos;re all caught up.</p>
          ) : (
            <ul className={styles.panelList}>
              {notifications.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    role="menuitem"
                    className={[styles.item, n.isRead ? "" : styles.itemUnread].join(" ")}
                    onClick={() => openItem(n)}
                  >
                    {n.actor ? (
                      <Avatar src={n.actor.image ?? undefined} initials={initials(n.actor.name)} size="sm" />
                    ) : (
                      <span className={styles.typeIcon}>{notificationIcon(n.type)}</span>
                    )}
                    <span className={styles.itemBody}>
                      <span className={styles.itemTitle}>{n.title}</span>
                      {n.body && <span className={styles.itemText}>{n.body}</span>}
                      <TimeAgo date={n.createdAt} className={styles.itemTime} />
                    </span>
                    {!n.isRead && <span className={styles.dot} aria-hidden />}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <Link href="/community/notifications" className={styles.panelFooter} onClick={() => setOpen(false)}>
            See all notifications →
          </Link>
        </div>
      )}
    </div>
  );
}
