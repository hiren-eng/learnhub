"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageSquare } from "lucide-react";
import styles from "./NavLive.module.css";

export function MessagesIcon({ unread }: { unread: number }) {
  const pathname = usePathname();
  const active = pathname.startsWith("/community/messages");
  return (
    <Link
      href="/community/messages"
      className={[styles.iconBtn, active ? styles.iconActive : ""].join(" ")}
      aria-label={unread > 0 ? `Messages, ${unread} unread` : "Messages"}
      title="Messages"
    >
      <MessageSquare />
      {unread > 0 && <span className={styles.badge} aria-hidden />}
    </Link>
  );
}
