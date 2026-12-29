"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { PenSquare } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { usePolling } from "@/hooks/usePolling";
import type { ConversationDTO } from "@/lib/community-types";
import { initials } from "@/lib/utils";
import { NewMessageDialog } from "./NewMessageDialog";
import { RoleBadge } from "./RoleBadge";
import { TimeAgo } from "./TimeAgo";
import styles from "./ConversationList.module.css";

const ONLINE_WINDOW_MS = 10 * 60 * 1000;

export function isOnline(lastSeenAt: string | null): boolean {
  return !!lastSeenAt && Date.now() - new Date(lastSeenAt).getTime() < ONLINE_WINDOW_MS;
}

interface Props {
  initial: ConversationDTO[];
  activeId?: string;
  viewerId: string;
}

export function ConversationList({ initial, activeId }: Props) {
  const [items, setItems] = useState<ConversationDTO[]>(initial);
  const [composing, setComposing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/community/conversations", { cache: "no-store" });
      if (!res.ok) return;
      const json: { conversations: ConversationDTO[] } = await res.json();
      setItems(json.conversations);
    } catch {
      /* keep last state */
    }
  }, []);

  usePolling(load, 10_000);

  return (
    <div className={styles.panel}>
      <div className={styles.head}>
        <h2 className={styles.title}>Messages</h2>
        <Button variant="ghost" size="sm" onClick={() => setComposing(true)}>
          <PenSquare size={13} />
          New message
        </Button>
      </div>

      {items.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>No conversations yet</p>
          <p className={styles.emptyHint}>Say hi to a member from their profile or start one here.</p>
        </div>
      ) : (
        <ul className={styles.list}>
          {items.map((c) => {
            const active = c.id === activeId;
            const unread = c.unreadCount > 0;
            return (
              <li key={c.id}>
                <Link href={`/community/messages/${c.id}`} className={[styles.row, active ? styles.rowActive : ""].join(" ")}>
                  <span className={styles.avatarWrap}>
                    <Avatar src={c.other.image ?? undefined} initials={initials(c.other.name)} size="md" />
                    {isOnline(c.other.lastSeenAt) && <span className={styles.online} title="Online" />}
                  </span>
                  <span className={styles.body}>
                    <span className={styles.topline}>
                      <span className={[styles.name, unread ? styles.bold : ""].join(" ")}>{c.other.name}</span>
                      <RoleBadge role={c.other.role} />
                      {c.lastMessageAt && <TimeAgo date={c.lastMessageAt} className={styles.time} />}
                    </span>
                    <span className={styles.preview}>
                      <span className={[styles.previewText, unread ? styles.bold : ""].join(" ")}>
                        {c.lastMessagePreview ?? "No messages yet"}
                      </span>
                      {unread && (
                        <span
                          className={styles.unreadDot}
                          aria-label={`${c.unreadCount} unread ${c.unreadCount === 1 ? "message" : "messages"}`}
                        />
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {composing && <NewMessageDialog onClose={() => setComposing(false)} />}
    </div>
  );
}
