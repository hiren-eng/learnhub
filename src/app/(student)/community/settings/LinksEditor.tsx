"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Check, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { SidebarLink } from "@/lib/community-types";
import styles from "./forms.module.css";

export function LinksEditor({ links }: { links: SidebarLink[] }) {
  const router = useRouter();
  const [items, setItems] = useState<SidebarLink[]>(links.length ? links : [{ label: "", url: "" }]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = (i: number, patch: Partial<SidebarLink>) =>
    setItems((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const remove = (i: number) => setItems((prev) => prev.filter((_, idx) => idx !== i));
  const move = (i: number, dir: -1 | 1) =>
    setItems((prev) => {
      const t = i + dir;
      if (t < 0 || t >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[t]] = [next[t], next[i]];
      return next;
    });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    const cleaned = items.map((l) => ({ label: l.label.trim(), url: l.url.trim() })).filter((l) => l.label && l.url);
    try {
      const res = await fetch("/api/community/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sidebarLinks: cleaned }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't save links.");
      setItems(cleaned.length ? cleaned : [{ label: "", url: "" }]);
      setSaved(true);
      router.refresh();
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <section className={styles.group}>
        <div className={styles.sectionHead}>
          <p className={styles.groupLabel}>Custom sidebar links</p>
          <Button type="button" size="sm" variant="outline" onClick={() => setItems((p) => [...p, { label: "", url: "" }])} disabled={items.length >= 12}>
            <Plus size={14} />
            Add link
          </Button>
        </div>
        <div className={styles.stack}>
          <p className={styles.help}>Shown under “Links” in the community sidebar. Use a relative path like <code>/courses</code> or a full URL.</p>
          <div className={styles.linkRows}>
            {items.map((l, i) => (
              <div key={i} className={styles.linkRow}>
                <Input value={l.label} onChange={(e) => update(i, { label: e.target.value })} placeholder="Label" maxLength={40} aria-label={`Link ${i + 1} label`} />
                <Input value={l.url} onChange={(e) => update(i, { url: e.target.value })} placeholder="/courses or https://…" maxLength={300} aria-label={`Link ${i + 1} URL`} />
                <div className={styles.rowActions}>
                  <button type="button" className={styles.iconBtn} aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp /></button>
                  <button type="button" className={styles.iconBtn} aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}><ArrowDown /></button>
                  <button type="button" className={[styles.iconBtn, styles.iconDanger].join(" ")} aria-label="Remove link" onClick={() => remove(i)}><Trash2 /></button>
                </div>
              </div>
            ))}
            {items.length === 0 && <p className={styles.muted}>No links. Add one above.</p>}
          </div>
          {error && <p className={styles.error}>{error}</p>}

          <div className={styles.actions}>
            {saved && <span className={styles.savedNote}><Check size={14} /> Saved</span>}
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 size={14} className={styles.spin} />}
              Save links
            </Button>
          </div>
        </div>
      </section>
    </form>
  );
}
