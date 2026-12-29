"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Ban, Check, UserCheck, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/community/EmptyState";
import { TimeAgo } from "@/components/community/TimeAgo";
import type { PendingRequest } from "@/lib/community";
import { initials } from "@/lib/utils";
import styles from "./forms.module.css";

type Action = "APPROVED" | "REMOVED" | "BLOCKED";

export function RequestsPanel({ initial }: { initial: PendingRequest[] }) {
  const router = useRouter();
  const [items, setItems] = useState<PendingRequest[]>(initial);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const act = async (req: PendingRequest, status: Action) => {
    setBusyId(req.id);
    setError(null);
    const snapshot = items;
    setItems((prev) => prev.filter((r) => r.id !== req.id));
    try {
      const res = await fetch(`/api/community/spaces/${req.space.id}/members`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: req.user.id, status }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Action failed.");
      router.refresh();
    } catch (err) {
      setItems(snapshot);
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className={styles.group}>
      <div className={styles.sectionHead}>
        <p className={styles.groupLabel}>Join requests</p>
        <span className={styles.headerMeta}>{items.length} pending</span>
      </div>
      {error && <p className={[styles.error, styles.inset].join(" ")}>{error}</p>}
      {items.length === 0 ? (
        <div className={styles.emptyWrap}>
          <EmptyState compact icon={<UserCheck />} title="No pending requests" hint="Requests to join private spaces will appear here for approval." />
        </div>
      ) : (
        <ul className={styles.requestList}>
          {items.map((r) => (
            <li key={r.id} className={[styles.requestRow, busyId === r.id ? styles.rowBusy : ""].join(" ")}>
              <Link href={`/community/members/${r.user.id}`} className={styles.requestUser}>
                <Avatar src={r.user.image ?? undefined} initials={initials(r.user.name)} size="md" />
                <span className={styles.requestText}>
                  <span className={styles.requestName}>{r.user.name}</span>
                  <span className={styles.requestMeta}>{r.user.headline ?? "Member"} · requested <TimeAgo date={r.createdAt} /></span>
                </span>
              </Link>
              <Link href={`/community/space/${r.space.slug}`} className={styles.spaceChip}>
                <span>{r.space.emoji ?? "#"}</span>{r.space.name}
              </Link>
              <div className={styles.requestActions}>
                <Button size="sm" onClick={() => act(r, "APPROVED")} disabled={busyId !== null}><Check size={13} />Approve</Button>
                <Button size="sm" variant="outline" onClick={() => act(r, "REMOVED")} disabled={busyId !== null}><X size={13} />Reject</Button>
                <Button size="sm" variant="ghost" className={styles.blockBtn} onClick={() => act(r, "BLOCKED")} disabled={busyId !== null} title="Reject and block from this space"><Ban size={13} />Block</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
