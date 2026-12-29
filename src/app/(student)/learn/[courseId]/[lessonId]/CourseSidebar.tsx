"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Circle,
  ClipboardList,
  FileText,
  Headphones,
  HelpCircle,
  Image as ImageIcon,
  Video,
} from "lucide-react";
import type { PlayerChapter } from "@/lib/student";
import { Progress } from "@/components/ui/Progress";
import styles from "./CourseSidebar.module.css";

interface CourseSidebarProps {
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  chapters: PlayerChapter[];
  currentLessonId: string;
  progressPct: number;
  completedLessons: number;
  totalLessons: number;
}

function TypeIcon({ type }: { type: string }) {
  switch (type) {
    case "VIDEO":
      return <Video className={styles.typeIcon} />;
    case "AUDIO":
      return <Headphones className={styles.typeIcon} />;
    case "QUIZ":
      return <HelpCircle className={styles.typeIcon} />;
    case "IMAGE":
      return <ImageIcon className={styles.typeIcon} />;
    case "ASSIGNMENT":
      return <ClipboardList className={styles.typeIcon} />;
    default:
      return <FileText className={styles.typeIcon} />;
  }
}

export function CourseSidebar({
  courseId,
  courseSlug,
  courseTitle,
  chapters,
  currentLessonId,
  progressPct,
  completedLessons,
  totalLessons,
}: CourseSidebarProps) {
  const currentRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "nearest" });
  }, [currentLessonId]);

  return (
    <div className={styles.sidebar}>
      <div className={styles.head}>
        <Link href={`/courses/${courseSlug}`} className={styles.courseTitle}>
          {courseTitle}
        </Link>
        <Progress value={progressPct} className={styles.progress} />
        <p className={styles.progressLabel}>
          {progressPct}% complete · {completedLessons}/{totalLessons} lessons
        </p>
      </div>

      <nav className={styles.chapters} aria-label="Course content">
        {chapters.map((chapter, i) => (
          <section key={chapter.id} className={styles.chapter}>
            <h3 className={styles.chapterTitle}>
              <span className={styles.chapterIndex}>{i + 1}</span>
              {chapter.title}
            </h3>
            <ul className={styles.lessonList}>
              {chapter.lessons.map((lesson) => {
                const isCurrent = lesson.id === currentLessonId;
                return (
                  <li key={lesson.id}>
                    <Link
                      href={`/learn/${courseId}/${lesson.id}`}
                      ref={isCurrent ? currentRef : undefined}
                      className={[styles.lessonRow, isCurrent ? styles.lessonCurrent : ""]
                        .filter(Boolean)
                        .join(" ")}
                      aria-current={isCurrent ? "page" : undefined}
                    >
                      {lesson.isCompleted ? (
                        <CheckCircle2 className={styles.doneIcon} />
                      ) : (
                        <Circle className={styles.todoIcon} />
                      )}
                      <TypeIcon type={lesson.type} />
                      <span className={styles.lessonTitle}>{lesson.title}</span>
                      {lesson.duration != null && (
                        <span className={styles.lessonDuration}>{lesson.duration}m</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>
    </div>
  );
}
