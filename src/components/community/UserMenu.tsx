"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOut } from "next-auth/react";
import { Bookmark, ChevronDown, LayoutDashboard, LogOut, Pencil, User } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { initials } from "@/lib/utils";
import styles from "./UserMenu.module.css";

interface Props {
  user: { id: string; name?: string | null; email?: string | null; image?: string | null; role?: string };
}

export function UserMenu({ user }: Props) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const displayName = user.name ?? user.email ?? "Member";
  const isStaff = user.role === "ADMIN" || user.role === "INSTRUCTOR";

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

  const close = () => setOpen(false);

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        type="button"
        className={[styles.trigger, open ? styles.triggerOpen : ""].join(" ")}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
      >
        <Avatar src={user.image ?? undefined} initials={initials(displayName)} size="sm" />
        <span className={styles.name}>{displayName}</span>
        <ChevronDown className={styles.chevron} />
      </button>

      {open && (
        <div className={styles.menu} role="menu" aria-label="Account">
          <div className={styles.menuHead}>
            <Avatar src={user.image ?? undefined} initials={initials(displayName)} size="md" />
            <div className={styles.menuHeadText}>
              <p className={styles.menuName}>{displayName}</p>
              {user.email && <p className={styles.menuEmail}>{user.email}</p>}
            </div>
          </div>
          <Link href={`/community/members/${user.id}`} role="menuitem" className={styles.item} onClick={close}><User />My profile</Link>
          <Link href="/community/profile" role="menuitem" className={styles.item} onClick={close}><Pencil />Edit profile</Link>
          <Link href="/community/bookmarks" role="menuitem" className={styles.item} onClick={close}><Bookmark />Bookmarks</Link>
          {isStaff && (
            <Link href="/admin/dashboard" role="menuitem" className={styles.item} onClick={close}><LayoutDashboard />Creator panel</Link>
          )}
          <div className={styles.divider} />
          <button type="button" role="menuitem" className={[styles.item, styles.danger].join(" ")} onClick={() => signOut({ callbackUrl: "/courses" })}>
            <LogOut />Sign out
          </button>
        </div>
      )}
    </div>
  );
}
