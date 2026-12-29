"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Download, Loader2, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Select } from "@/components/ui/Select";
import { formatCurrency } from "@/lib/utils";
import { formatSessionDate, formatSessionTime } from "@/lib/webinar-types";
import styles from "./page.module.css";

export interface AdminWebinar {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  promise: string | null;
  startsAt: string;
  durationMins: number;
  hostIds: string[];
  isFree: boolean;
  price: number;
  capacity: number | null;
  /** Seats actually held: free registrations plus paid ones that went through. */
  registrationsCount: number;
  /** Paid sessions only — leads who started checkout and didn't finish. */
  unpaidCount: number;
  replayUrl: string | null;
  isPublished: boolean;
  topicSlugs: string[];
  ogImage: string | null;
}

export interface HostOption {
  id: string;
  name: string;
}

type Draft = Omit<AdminWebinar, "id" | "registrationsCount" | "unpaidCount">;

function emptyDraft(): Draft {
  // Default to next week, 7pm IST — the slot most sessions actually run in.
  const d = new Date();
  d.setDate(d.getDate() + 7);
  d.setHours(19, 0, 0, 0);
  return {
    title: "",
    slug: "",
    summary: "",
    promise: "",
    startsAt: toLocalInput(d.toISOString()),
    durationMins: 60,
    hostIds: [],
    isFree: true,
    price: 0,
    capacity: null,
    replayUrl: "",
    isPublished: false,
    topicSlugs: [],
    ogImage: "",
  };
}

/** ISO → the value shape a datetime-local input expects, in the viewer's zone. */
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function WebinarsClient({
  initial,
  hosts,
  topics,
}: {
  initial: AdminWebinar[];
  hosts: HostOption[];
  topics: { slug: string; label: string }[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<{ id: string | null; draft: Draft } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startCreate = () => {
    setError(null);
    setEditing({ id: null, draft: emptyDraft() });
  };

  const startEdit = (w: AdminWebinar) => {
    setError(null);
    setEditing({
      id: w.id,
      draft: {
        title: w.title,
        slug: w.slug,
        summary: w.summary ?? "",
        promise: w.promise ?? "",
        startsAt: toLocalInput(w.startsAt),
        durationMins: w.durationMins,
        hostIds: w.hostIds,
        isFree: w.isFree,
        price: w.price,
        capacity: w.capacity,
        replayUrl: w.replayUrl ?? "",
        isPublished: w.isPublished,
        topicSlugs: w.topicSlugs,
        ogImage: w.ogImage ?? "",
      },
    });
  };

  const patch = (fields: Partial<Draft>) =>
    setEditing((e) => (e ? { ...e, draft: { ...e.draft, ...fields } } : e));

  const save = async () => {
    if (!editing) return;
    setBusy(true);
    setError(null);
    try {
      const { draft } = editing;
      const res = await fetch(
        editing.id ? `/api/admin/webinars/${editing.id}` : "/api/admin/webinars",
        {
          method: editing.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...draft,
            // datetime-local has no zone; the browser's own zone is the intent.
            startsAt: new Date(draft.startsAt).toISOString(),
            price: Number(draft.price) || 0,
            durationMins: Number(draft.durationMins) || 60,
            capacity: draft.capacity === null ? null : Number(draft.capacity) || null,
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Couldn't save this session.");
        return;
      }
      setEditing(null);
      router.refresh();
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (w: AdminWebinar) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/webinars/${w.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Couldn't delete this session.");
        return;
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className={styles.toolbar}>
        <Button onClick={startCreate} disabled={busy}>
          <Plus className={styles.btnIcon} />
          New session
        </Button>
      </div>

      {error && <p className={styles.error}>{error}</p>}

      {editing && (
        <form
          className={styles.editor}
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <h2 className={styles.editorTitle}>
            {editing.id ? "Edit session" : "New session"}
          </h2>

          <div className={styles.grid}>
            <div className={styles.fieldWide}>
              <Label htmlFor="w-title">Title</Label>
              <Input
                id="w-title"
                value={editing.draft.title}
                onChange={(e) => patch({ title: e.target.value })}
                required
                maxLength={160}
              />
            </div>

            <div className={styles.fieldWide}>
              <Label htmlFor="w-slug">URL slug</Label>
              <Input
                id="w-slug"
                value={editing.draft.slug}
                onChange={(e) => patch({ slug: e.target.value })}
                placeholder="Leave blank to generate from the title"
              />
              <p className={styles.hint}>
                /workshops/{editing.draft.slug || "…"} — this is the ad destination, so
                don&apos;t change it once it&apos;s been shared.
              </p>
            </div>

            <div className={styles.field}>
              <Label htmlFor="w-start">Starts</Label>
              <Input
                id="w-start"
                type="datetime-local"
                value={editing.draft.startsAt}
                onChange={(e) => patch({ startsAt: e.target.value })}
                required
              />
            </div>

            <div className={styles.field}>
              <Label htmlFor="w-duration">Duration (minutes)</Label>
              <Input
                id="w-duration"
                type="number"
                min={10}
                max={600}
                value={editing.draft.durationMins}
                onChange={(e) => patch({ durationMins: Number(e.target.value) })}
              />
            </div>

            <div className={styles.fieldWide}>
              <Label htmlFor="w-summary">One-line summary</Label>
              <Input
                id="w-summary"
                value={editing.draft.summary ?? ""}
                onChange={(e) => patch({ summary: e.target.value })}
                maxLength={300}
              />
              <p className={styles.hint}>Shown on the schedule list and in link previews.</p>
            </div>

            <div className={styles.fieldWide}>
              <Label htmlFor="w-promise">The promise</Label>
              <Textarea
                id="w-promise"
                rows={4}
                value={editing.draft.promise ?? ""}
                onChange={(e) => patch({ promise: e.target.value })}
                maxLength={2000}
              />
              <p className={styles.hint}>
                One paragraph on the landing page: what someone walks away able to do.
              </p>
            </div>

            <fieldset className={styles.fieldWide}>
              <legend className={styles.legend}>Hosts</legend>
              <div className={styles.checkRow}>
                {hosts.map((h) => (
                  <label key={h.id} className={styles.check}>
                    <input
                      type="checkbox"
                      checked={editing.draft.hostIds.includes(h.id)}
                      onChange={(e) =>
                        patch({
                          hostIds: e.target.checked
                            ? [...editing.draft.hostIds, h.id]
                            : editing.draft.hostIds.filter((id) => id !== h.id),
                        })
                      }
                    />
                    {h.name}
                  </label>
                ))}
                {hosts.length === 0 && (
                  <p className={styles.hint}>
                    No staff accounts yet — run <code>npm run seed</code> to create them.
                  </p>
                )}
              </div>
            </fieldset>

            <fieldset className={styles.fieldWide}>
              <legend className={styles.legend}>Related tracks</legend>
              <div className={styles.checkRow}>
                {topics.map((t) => (
                  <label key={t.slug} className={styles.check}>
                    <input
                      type="checkbox"
                      checked={editing.draft.topicSlugs.includes(t.slug)}
                      onChange={(e) =>
                        patch({
                          topicSlugs: e.target.checked
                            ? [...editing.draft.topicSlugs, t.slug]
                            : editing.draft.topicSlugs.filter((s) => s !== t.slug),
                        })
                      }
                    />
                    {t.label}
                  </label>
                ))}
              </div>
              <p className={styles.hint}>
                Adds the related-course chip to this session, linking to the matching course.
              </p>
            </fieldset>

            <div className={styles.field}>
              <Label htmlFor="w-paid">Price</Label>
              <Select
                id="w-paid"
                value={editing.draft.isFree ? "free" : "paid"}
                onChange={(e) =>
                  patch({ isFree: e.target.value === "free", price: e.target.value === "free" ? 0 : editing.draft.price })
                }
              >
                <option value="free">Free</option>
                <option value="paid">Paid</option>
              </Select>
            </div>

            {!editing.draft.isFree && (
              <div className={styles.field}>
                <Label htmlFor="w-price">Amount (₹)</Label>
                <Input
                  id="w-price"
                  type="number"
                  min={0}
                  value={editing.draft.price}
                  onChange={(e) => patch({ price: Number(e.target.value) })}
                />
              </div>
            )}

            <div className={styles.field}>
              <Label htmlFor="w-capacity">Capacity</Label>
              <Input
                id="w-capacity"
                type="number"
                min={1}
                value={editing.draft.capacity ?? ""}
                onChange={(e) =>
                  patch({ capacity: e.target.value === "" ? null : Number(e.target.value) })
                }
                placeholder="Uncapped"
              />
              <p className={styles.hint}>
                Leave blank for uncapped — the seats indicator only shows when there&apos;s a cap.
              </p>
            </div>

            <div className={styles.fieldWide}>
              <Label htmlFor="w-replay">Replay URL</Label>
              <Input
                id="w-replay"
                value={editing.draft.replayUrl ?? ""}
                onChange={(e) => patch({ replayUrl: e.target.value })}
                placeholder="Add after the session — members only"
              />
            </div>

            <div className={styles.fieldWide}>
              <Label htmlFor="w-og">Social preview image URL</Label>
              <Input
                id="w-og"
                value={editing.draft.ogImage ?? ""}
                onChange={(e) => patch({ ogImage: e.target.value })}
                placeholder="Optional — one is generated from the session details"
              />
            </div>

            <label className={[styles.check, styles.fieldWide].join(" ")}>
              <input
                type="checkbox"
                checked={editing.draft.isPublished}
                onChange={(e) => patch({ isPublished: e.target.checked })}
              />
              Published — visible on /webinars and its landing page is live
            </label>
          </div>

          <div className={styles.editorActions}>
            <Button type="button" variant="ghost" onClick={() => setEditing(null)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !editing.draft.title.trim()}>
              {busy && <Loader2 className={[styles.btnIcon, styles.spin].join(" ")} />}
              {editing.id ? "Save changes" : "Create session"}
            </Button>
          </div>
        </form>
      )}

      {initial.length === 0 ? (
        <div className={styles.empty}>
          <CalendarClock size={24} strokeWidth={1.5} />
          <p className={styles.emptyTitle}>No sessions yet</p>
          <p className={styles.emptyBody}>
            Create one and it appears on the schedule with its own landing page,
            countdown and registration form.
          </p>
        </div>
      ) : (
        <ul className={styles.list}>
          {initial.map((w) => (
            <li key={w.id} className={styles.row}>
              <div className={styles.rowWhen}>
                <span className={styles.rowDate}>{formatSessionDate(w.startsAt)}</span>
                <span className={styles.rowTime}>{formatSessionTime(w.startsAt)}</span>
              </div>

              <div className={styles.rowMain}>
                <p className={styles.rowTitle}>{w.title}</p>
                <p className={styles.rowMeta}>
                  <a
                    href={`/workshops/${w.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.rowLink}
                  >
                    /workshops/{w.slug}
                  </a>
                  <span className={styles.rowSep}>·</span>
                  {w.isFree ? "Free" : formatCurrency(w.price)}
                  {w.capacity !== null && (
                    <>
                      <span className={styles.rowSep}>·</span>
                      {w.registrationsCount}/{w.capacity} seats
                    </>
                  )}
                </p>
              </div>

              <div className={styles.rowStatus}>
                {w.isPublished ? (
                  <Badge variant="success">Published</Badge>
                ) : (
                  <Badge variant="outline">Draft</Badge>
                )}
                <span className={styles.rowCount}>
                  {w.registrationsCount} registered
                  {w.unpaidCount > 0 && ` · ${w.unpaidCount} unpaid`}
                </span>
              </div>

              <div className={styles.rowActions}>
                <Button size="sm" variant="outline" onClick={() => startEdit(w)} disabled={busy}>
                  Edit
                </Button>
                {w.registrationsCount + w.unpaidCount > 0 && (
                  <a
                    className={styles.exportLink}
                    href={`/api/admin/webinars/${w.id}/registrations`}
                    title="Download registrations as CSV"
                  >
                    <Download />
                    Leads
                  </a>
                )}
                {w.registrationsCount + w.unpaidCount === 0 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => remove(w)}
                    disabled={busy}
                    aria-label={`Delete ${w.title}`}
                  >
                    <Trash2 className={styles.btnIcon} />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
