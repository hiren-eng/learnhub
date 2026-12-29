"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import styles from "./LessonControls.module.css";

interface LessonControlsProps {
  lessonId: string;
  isCompleted: boolean;
  prevLessonId: string | null;
  nextLessonId: string | null;
  courseId: string;
}

export function LessonControls({
  lessonId,
  isCompleted,
  prevLessonId,
  nextLessonId,
  courseId,
}: LessonControlsProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [celebrate, setCelebrate] = useState(false);

  const toggleComplete = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, isCompleted: !isCompleted }),
      });
      if (res.ok) {
        const json: { courseCompleted?: boolean } = await res.json();
        if (json.courseCompleted) setCelebrate(true);
        else setCelebrate(false);
        router.refresh();
      }
    } catch {
      // network error — leave state unchanged
    } finally {
      setSaving(false);
    }
  };

  return (
    <footer className={styles.bar}>
      {celebrate && (
        <div className={styles.celebrate}>
          🎉 Course complete! Your progress is saved.
        </div>
      )}
      <div className={styles.row}>
        <Button
          variant="outline"
          disabled={!prevLessonId}
          onClick={() => prevLessonId && router.push(`/learn/${courseId}/${prevLessonId}`)}
          className={styles.navBtn}
        >
          <ChevronLeft className={styles.btnIcon} />
          Previous
        </Button>

        <div className={styles.center}>
          {isCompleted ? (
            <Button
              variant="outline"
              onClick={toggleComplete}
              disabled={saving}
              className={styles.completedBtn}
            >
              {saving ? (
                <Loader2 className={`${styles.btnIcon} ${styles.spin}`} />
              ) : (
                <CheckCircle2 className={styles.btnIcon} />
              )}
              Completed ✓
            </Button>
          ) : (
            <Button variant="primary" onClick={toggleComplete} disabled={saving}>
              {saving ? (
                <Loader2 className={`${styles.btnIcon} ${styles.spin}`} />
              ) : (
                <CheckCircle2 className={styles.btnIcon} />
              )}
              Mark as complete
            </Button>
          )}
        </div>

        <Button
          variant="primary"
          disabled={!nextLessonId}
          onClick={() => nextLessonId && router.push(`/learn/${courseId}/${nextLessonId}`)}
          className={styles.navBtn}
        >
          Next lesson
          <ChevronRight className={styles.btnIcon} />
        </Button>
      </div>
    </footer>
  );
}
