"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ban, Check, Loader2, MoreHorizontal, Shield, ShieldOff, UserMinus, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/community/EmptyState";
import { LevelBadge } from "@/components/community/LevelBadge";
import { RoleBadge } from "@/components/community/RoleBadge";
import { TimeAgo } from "@/components/community/TimeAgo";
import type { MemberDTO } from "@/lib/community-types";
import { initials } from "@/lib/utils";
import styles from "./SpaceMembersPanel.module.css";

interface Props {
  spaceId: string;
  members: MemberDTO[];
  canModerate: boolean;
  mode: "members" | "requests";
  viewerId: string;
}

type Action = { status?: "APPROVED" | "BLOCKED" | "REMOVED"; role?: "MEMBER" | "MODERATOR" };

export function SpaceMembersPanel({ spaceId, members, canModerate, mode, viewerId }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [gone, setGone] = useState<Set<string>>(new Set());

  const act = async (userId: string, action: Action) => {
    setBusy(userId);
    setError(null);
    setMenuFor(null);
    try {
      const res = await fetch(`/api/community/spaces/${spaceId}/members`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, ...action }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
      if (mode === "requests" || action.status === "REMOVED" || action.status === "BLOCKED") setGone((g) => new Set(g).add(userId));
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const visible = members.filter((m) => !gone.has(m.id));

  if (visible.length === 0) {
    return mode === "requests" ? (
      <EmptyState compact icon={<Check />} title="No pending requests" hint="Join requests for this private space will appear here." />
    ) : (
      <EmptyState compact icon={<UserMinus />} title="No members yet" hint="Members who join this space will be listed here." />
    );
  }

  return (
    <div className={styles.panel}>
      {error && <p className={styles.error}>{error}</p>}
      <ul className={styles.list}>
        {visible.map((m) => (
          <li key={m.id} className={styles.row}>
            <Link href={`/community/members/${m.id}`} className={styles.who}>
              <Avatar src={m.image ?? undefined} initials={initials(m.name)} size="md" />
              <span className={styles.whoText}>
                <span className={styles.nameRow}>
                  <span className={styles.name}>{m.name}</span>
                  <RoleBadge role={m.role} spaceRole={m.spaceRole} />
                  <LevelBadge level={m.level} />
                </span>
                <span className={styles.meta}>
                  {m.headline ? m.headline : mode === "requests" ? <>Requested <TimeAgo date={m.createdAt} /></> : <>Joined <TimeAgo date={m.createdAt} /></>}
                </span>
              </span>
            </Link>

            {canModerate && m.id !== viewerId && (
              mode === "requests" ? (
                <div className={styles.actions}>
                  <Button size="sm" onClick={() => act(m.id, { status: "APPROVED" })} disabled={busy === m.id}>
                    {busy === m.id ? <Loader2 className={styles.spin} /> : <Check className={styles.icon} />}Approve
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => act(m.id, { status: "REMOVED" })} disabled={busy === m.id}><X className={styles.icon} />Reject</Button>
                  <Button size="sm" variant="ghost" onClick={() => act(m.id, { status: "BLOCKED" })} disabled={busy === m.id} title="Block from this space"><Ban className={styles.icon} /></Button>
                </div>
              ) : (
                <div className={styles.menuWrap}>
                  <button type="button" className={styles.menuBtn} aria-label={`Actions for ${m.name}`} aria-expanded={menuFor === m.id} onClick={() => setMenuFor(menuFor === m.id ? null : m.id)} disabled={busy === m.id}>
                    {busy === m.id ? <Loader2 className={styles.spin} /> : <MoreHorizontal />}
                  </button>
                  {menuFor === m.id && (
                    <div className={styles.menu} role="menu" onMouseLeave={() => setMenuFor(null)}>
                      {m.spaceRole === "MODERATOR" ? (
                        <button type="button" role="menuitem" className={styles.menuItem} onClick={() => act(m.id, { role: "MEMBER" })}><ShieldOff />Remove moderator</button>
                      ) : (
                        <button type="button" role="menuitem" className={styles.menuItem} onClick={() => act(m.id, { role: "MODERATOR" })}><Shield />Make moderator</button>
                      )}
                      <button type="button" role="menuitem" className={styles.menuItem} onClick={() => act(m.id, { status: "REMOVED" })}><UserMinus />Remove from space</button>
                      <button type="button" role="menuitem" className={[styles.menuItem, styles.menuDanger].join(" ")} onClick={() => act(m.id, { status: "BLOCKED" })}><Ban />Block</button>
                    </div>
                  )}
                </div>
              )
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
