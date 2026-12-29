"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, ExternalLink, Home, Lock, MessageSquare, Plus, Settings, Trophy, Users } from "lucide-react";
import type { CommunityDTO, SpaceDTO } from "@/lib/community-types";
import styles from "./CommunitySidebar.module.css";

interface Props {
  community: CommunityDTO;
  spaces: SpaceDTO[];
  memberCount: number;
  pendingCount: number;
  unreadMessages: number;
  isStaff: boolean;
}

const NAV = [
  { href: "/community", label: "Home", icon: Home, exact: true },
  { href: "/community/members", label: "Members", icon: Users },
  { href: "/community/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/community/messages", label: "Messages", icon: MessageSquare },
  { href: "/community/bookmarks", label: "Bookmarks", icon: Bookmark },
];

export function CommunitySidebar({ community, spaces, memberCount, pendingCount, unreadMessages, isStaff }: Props) {
  const pathname = usePathname();
  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  return (
    <nav className={styles.sidebar} aria-label="Community">
      <div className={styles.brand}>
        <p className={styles.brandName}>{community.name}</p>
        <p className={styles.brandMeta}>
          {memberCount.toLocaleString("en-US")} {memberCount === 1 ? "member" : "members"}
        </p>
      </div>

      <ul className={styles.list}>
        {NAV.map(({ href, label, icon: Icon, exact }) => (
          <li key={href}>
            <Link href={href} className={[styles.item, isActive(href, exact) ? styles.active : ""].join(" ")}>
              <Icon />
              <span className={styles.itemLabel}>{label}</span>
              {/* A genuine unread signal earns the accent — as a dot, not a filled count (DESIGN.md §1). */}
              {href === "/community/messages" && unreadMessages > 0 && (
                <span className={styles.unreadDot} aria-label={`${unreadMessages} unread`} />
              )}
            </Link>
          </li>
        ))}
        {isStaff && (
          <li>
            <Link
              href="/community/settings"
              className={[styles.item, isActive("/community/settings") ? styles.active : ""].join(" ")}
            >
              <Settings />
              <span className={styles.itemLabel}>Settings</span>
              {pendingCount > 0 && (
                <span className={styles.count} title="Pending join requests">{pendingCount}</span>
              )}
            </Link>
          </li>
        )}
      </ul>

      <div className={styles.sectionHead}>
        <span className={styles.sectionLabel}>Spaces</span>
        {isStaff && (
          <Link
            href="/community/settings?tab=spaces&new=1"
            className={styles.sectionAction}
            aria-label="New space"
            title="New space"
          >
            <Plus />
          </Link>
        )}
      </div>
      <ul className={styles.list}>
        {spaces.map((s) => {
          const href = `/community/space/${s.slug}`;
          return (
            <li key={s.id}>
              <Link href={href} className={[styles.item, styles.space, isActive(href) ? styles.active : ""].join(" ")}>
                {/* Colour dot, never the space emoji — emoji are content, not an icon set (§4). */}
                <span
                  className={styles.dot}
                  style={s.color ? { background: s.color } : undefined}
                  aria-hidden
                />
                <span className={styles.itemLabel}>{s.name}</span>
                {s.privacy !== "PUBLIC" && <Lock className={styles.lock} aria-label="Private space" />}
                {s.canModerate && s.pendingCount > 0 && <span className={styles.count}>{s.pendingCount}</span>}
              </Link>
            </li>
          );
        })}
        {spaces.length === 0 && <li className={styles.muted}>No spaces yet</li>}
      </ul>

      {community.sidebarLinks.length > 0 && (
        <>
          <div className={styles.sectionHead}>
            <span className={styles.sectionLabel}>Links</span>
          </div>
          <ul className={styles.list}>
            {community.sidebarLinks.map((l, i) => {
              const external = /^https?:\/\//.test(l.url);
              return (
                <li key={`${l.url}-${i}`}>
                  <a
                    href={l.url}
                    className={styles.item}
                    target={external ? "_blank" : undefined}
                    rel={external ? "noopener noreferrer" : undefined}
                  >
                    <ExternalLink />
                    <span className={styles.itemLabel}>{l.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <p className={styles.footer}>Powered by LearnHub</p>
    </nav>
  );
}
