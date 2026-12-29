"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowDown, ArrowUp, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SpaceForm } from "@/components/community/SpaceForm";
import type { SpaceDTO } from "@/lib/community-types";
import styles from "./forms.module.css";

const PRIVACY_BADGE: Record<SpaceDTO["privacy"], { label: string; variant: "success" | "warning" | "default" }> = {
  PUBLIC: { label: "Public", variant: "success" },
  PRIVATE: { label: "Private", variant: "warning" },
  SECRET: { label: "Secret", variant: "default" },
};

interface Props {
  spaces: SpaceDTO[];
  openNew?: boolean;
  editId?: string | null;
}

export function SpacesManager({ spaces, openNew = false, editId = null }: Props) {
  const router = useRouter();
  const [items, setItems] = useState<SpaceDTO[]>(spaces);
  const [creating, setCreating] = useState(openNew);
  const [editing, setEditing] = useState<SpaceDTO | null>(() => spaces.find((s) => s.id === editId) ?? null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Adopt fresh server data after router.refresh() (React's "derive state from props" pattern).
  const [prevSpaces, setPrevSpaces] = useState(spaces);
  if (spaces !== prevSpaces) {
    setPrevSpaces(spaces);
    setItems(spaces);
  }

  const closeForm = () => {
    setCreating(false);
    setEditing(null);
    if (openNew || editId) router.replace("/community/settings?tab=spaces");
  };

  const remove = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/community/spaces/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error ?? "Couldn't delete the space.");
      setItems((prev) => prev.filter((s) => s.id !== id));
      setConfirmId(null);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const move = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const a = items[index];
    const b = items[target];
    const next = [...items];
    next[index] = b;
    next[target] = a;
    setItems(next);
    setBusyId(a.id);
    setError(null);
    try {
      await Promise.all([
        fetch(`/api/community/spaces/${a.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sortOrder: target }) }),
        fetch(`/api/community/spaces/${b.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sortOrder: index }) }),
      ]);
      router.refresh();
    } catch {
      setItems(items);
      setError("Couldn't reorder spaces.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <section className={styles.group}>
        <div className={styles.sectionHead}>
          <p className={styles.groupLabel}>Spaces</p>
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus size={14} />
            New space
          </Button>
        </div>

        {error && <p className={[styles.error, styles.inset].join(" ")}>{error}</p>}

        {items.length === 0 ? (
          <p className={styles.emptyRow}>No spaces yet. Create the first one to give members a place to post.</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Space</th>
                  <th>Privacy</th>
                  <th className={styles.num}>Members</th>
                  <th className={styles.num}>Posts</th>
                  <th className={styles.num}>Pending</th>
                  <th className={styles.actionsCol}><span className={styles.srOnly}>Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {items.map((s, i) => {
                  const badge = PRIVACY_BADGE[s.privacy];
                  return (
                    <tr key={s.id} className={busyId === s.id ? styles.rowBusy : ""}>
                      <td>
                        <div className={styles.spaceCell}>
                          <span
                            className={styles.spaceDot}
                            style={s.color ? { background: s.color, color: s.color } : undefined}
                            aria-hidden="true"
                          />
                          <span className={styles.spaceText}>
                            <span className={styles.spaceName}>
                              {s.name}
                              {s.isLocked && <Lock className={styles.lockIcon} aria-label="Only moderators can post" />}
                            </span>
                            <Link href={`/community/space/${s.slug}`} className={styles.spaceSlug}>/community/space/{s.slug}</Link>
                          </span>
                        </div>
                      </td>
                      <td><Badge variant={badge.variant}>{badge.label}</Badge></td>
                      <td className={styles.num}>{s.memberCount}</td>
                      <td className={styles.num}>{s.postCount}</td>
                      <td className={styles.num}>
                        {s.pendingCount > 0 ? <Link href="/community/settings?tab=requests" className={styles.pendingLink}>{s.pendingCount}</Link> : <span className={styles.muted}>0</span>}
                      </td>
                      <td>
                        <div className={styles.rowActions}>
                          <button type="button" className={styles.iconBtn} aria-label="Move up" disabled={i === 0 || busyId !== null} onClick={() => move(i, -1)}><ArrowUp /></button>
                          <button type="button" className={styles.iconBtn} aria-label="Move down" disabled={i === items.length - 1 || busyId !== null} onClick={() => move(i, 1)}><ArrowDown /></button>
                          <button type="button" className={styles.iconBtn} aria-label={`Edit ${s.name}`} onClick={() => setEditing(s)}><Pencil /></button>
                          {confirmId === s.id ? (
                            <span className={styles.confirm}>
                              <span>Delete?</span>
                              <Button size="sm" variant="danger" onClick={() => remove(s.id)} disabled={busyId === s.id}>Yes</Button>
                              <Button size="sm" variant="ghost" onClick={() => setConfirmId(null)}>No</Button>
                            </span>
                          ) : (
                            <button type="button" className={[styles.iconBtn, styles.iconDanger].join(" ")} aria-label={`Delete ${s.name}`} onClick={() => setConfirmId(s.id)}><Trash2 /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className={styles.tableFoot}>Deleting a space keeps its posts (they become unassigned) but removes memberships and pending requests.</p>
      </section>

      {(creating || editing) && (
        <SpaceForm space={editing} onClose={closeForm} onSaved={(saved) => setItems((prev) => (prev.some((s) => s.id === saved.id) ? prev.map((s) => (s.id === saved.id ? saved : s)) : [...prev, saved]))} />
      )}
    </>
  );
}
