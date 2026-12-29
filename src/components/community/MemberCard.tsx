import Link from "next/link";
import type { ReactNode } from "react";
import { MapPin } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import type { MemberDTO } from "@/lib/community-types";
import { initials } from "@/lib/utils";
import { LevelBadge } from "./LevelBadge";
import { MessageButton } from "./MessageButton";
import { RoleBadge } from "./RoleBadge";
import styles from "./MemberCard.module.css";

interface Props {
  member: MemberDTO;
  viewerId: string;
  compact?: boolean;
  actions?: ReactNode;
}

const ONLINE_WINDOW_MS = 10 * 60 * 1000;

export function isOnline(lastSeenAt: string | null): boolean {
  return !!lastSeenAt && Date.now() - new Date(lastSeenAt).getTime() < ONLINE_WINDOW_MS;
}

export function joinedLabel(iso: string): string {
  return new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" }).format(new Date(iso));
}

/** A row in a ruled list — the containing list draws the hairlines (DESIGN.md §3). */
export function MemberCard({ member, viewerId, compact = false, actions }: Props) {
  const self = member.id === viewerId;
  const href = `/community/members/${member.id}`;
  const online = isOnline(member.lastSeenAt);

  return (
    <article className={[styles.row, compact ? styles.compact : ""].filter(Boolean).join(" ")}>
      <Link href={href} className={styles.avatarWrap} aria-label={member.name}>
        <Avatar src={member.image ?? undefined} initials={initials(member.name)} size={compact ? "md" : "lg"} />
        {online && <span className={styles.onlineDot} title="Online now" />}
      </Link>

      <div className={styles.body}>
        <span className={styles.nameRow}>
          <Link href={href} className={styles.name}>{member.name}</Link>
          <RoleBadge role={member.role} spaceRole={member.spaceRole} />
          <LevelBadge level={member.level} />
        </span>
        {member.headline ? (
          <p className={styles.headline}>{member.headline}</p>
        ) : member.username ? (
          <p className={styles.handle}>@{member.username}</p>
        ) : null}
        {!compact && member.location && (
          <p className={styles.location}><MapPin />{member.location}</p>
        )}
      </div>

      {!compact && (
        <div className={styles.data}>
          <span className={styles.joined}>Joined {joinedLabel(member.createdAt)}</span>
          <span className={styles.xp}>{member.xp.toLocaleString("en-US")} XP</span>
        </div>
      )}

      <div className={styles.actions}>
        {actions}
        {!self && <MessageButton userId={member.id} size="sm" variant="outline" />}
      </div>
    </article>
  );
}
