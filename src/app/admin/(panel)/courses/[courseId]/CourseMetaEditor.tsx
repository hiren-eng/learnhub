"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import styles from "./page.module.css";

/* Track and byline for a course.
 *
 * The track is the shared taxonomy slug — the first one selected becomes the
 * course's primary track, which is what a #geo chip on a post or a webinar
 * deep-links to. The byline is the staff who front the course; on a
 * personal-brand platform, that's a trust signal, not decoration (feedback §1). */

interface Props {
  courseId: string;
  topics: { slug: string; label: string }[];
  staff: { id: string; name: string }[];
  initialTopicSlugs: string[];
  initialInstructorIds: string[];
}

export function CourseMetaEditor({
  courseId,
  topics,
  staff,
  initialTopicSlugs,
  initialInstructorIds,
}: Props) {
  const [topicSlugs, setTopicSlugs] = useState(initialTopicSlugs);
  const [instructorIds, setInstructorIds] = useState(initialInstructorIds);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirty =
    topicSlugs.join(",") !== initialTopicSlugs.join(",") ||
    instructorIds.join(",") !== initialInstructorIds.join(",");

  const toggle = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  const save = async () => {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch(`/api/courses/${courseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topicSlugs, instructorIds }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Couldn't save.");
        return;
      }
      setSaved(true);
    } catch {
      setError("Couldn't reach the server.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.metaEditor}>
      <fieldset className={styles.metaGroup}>
        <legend className={styles.metaLegend}>Tracks</legend>
        <div className={styles.metaChecks}>
          {topics.map((t) => (
            <label key={t.slug} className={styles.metaCheck}>
              <input
                type="checkbox"
                checked={topicSlugs.includes(t.slug)}
                onChange={() => {
                  setSaved(false);
                  setTopicSlugs((s) => toggle(s, t.slug));
                }}
              />
              {t.label}
            </label>
          ))}
        </div>
        <p className={styles.metaHint}>
          {topicSlugs[0]
            ? `Primary track: ${topics.find((t) => t.slug === topicSlugs[0])?.label ?? topicSlugs[0]} — #${topicSlugs[0]} chips across the platform link here.`
            : "Pick a track so related tags link to this course."}
        </p>
      </fieldset>

      <fieldset className={styles.metaGroup}>
        <legend className={styles.metaLegend}>Byline</legend>
        <div className={styles.metaChecks}>
          {staff.map((s) => (
            <label key={s.id} className={styles.metaCheck}>
              <input
                type="checkbox"
                checked={instructorIds.includes(s.id)}
                onChange={() => {
                  setSaved(false);
                  setInstructorIds((v) => toggle(v, s.id));
                }}
              />
              {s.name}
            </label>
          ))}
        </div>
        <p className={styles.metaHint}>Name and photo shown on the course card and detail page.</p>
      </fieldset>

      {error && <p className={styles.metaError}>{error}</p>}

      <Button size="sm" onClick={save} disabled={busy || !dirty}>
        {busy && <Loader2 className={styles.metaSpin} />}
        {saved && !dirty ? "Saved" : "Save track & byline"}
      </Button>
    </div>
  );
}
