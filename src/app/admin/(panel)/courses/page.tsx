"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Plus, Search, Users } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { formatCurrency, formatNumber } from "@/lib/utils";
import styles from "./page.module.css";

type CourseLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

interface CourseView {
  id: string;
  title: string;
  description: string;
  level: CourseLevel;
  price: number;
  isPublished: boolean;
  isFree: boolean;
  chapters: number;
  enrolled: number;
}

interface ApiCourse {
  id: string;
  title: string;
  description: string | null;
  level: CourseLevel;
  price: number;
  isPublished: boolean;
  isFree: boolean;
  _count: { chapters: number; enrollments: number };
}

// A stable low-saturation ground per course — a quiet identity, not a rainbow
// placeholder (DESIGN.md).
const TONES: string[] = [styles.tone0, styles.tone1, styles.tone2, styles.tone3];

function toneFor(key: string) {
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return TONES[hash % TONES.length];
}

const LEVEL_LABELS: Record<CourseLevel, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

const LEVEL_BADGE_VARIANT: Record<CourseLevel, "outline"> = {
  BEGINNER: "outline",
  INTERMEDIATE: "outline",
  ADVANCED: "outline",
};

type LevelFilter = "ALL" | CourseLevel;
type StatusFilter = "all" | "published" | "draft";

export default function CoursesPage() {
  const router = useRouter();
  // Starts empty on purpose: an install with no courses should say so, not show
  // invented ones (feedback §1 — placeholder content isn't launch-ready state).
  const [courses, setCourses] = useState<CourseView[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/courses");
        if (!res.ok) return;
        const data: unknown = await res.json();
        if (!Array.isArray(data)) return;
        const mapped: CourseView[] = (data as ApiCourse[]).map((c) => ({
          id: c.id,
          title: c.title,
          description: c.description ?? "No description yet.",
          level: c.level ?? "BEGINNER",
          price: c.price ?? 0,
          isPublished: c.isPublished ?? false,
          isFree: c.isFree ?? c.price === 0,
          chapters: c._count?.chapters ?? 0,
          enrolled: c._count?.enrollments ?? 0,
        }));
        if (!cancelled) setCourses(mapped);
      } catch {
        // Leave the list empty — the empty state is the honest answer.
      } finally {
        if (!cancelled) setLoaded(true);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesQuery = q === "" || course.title.toLowerCase().includes(q);
      const matchesLevel = levelFilter === "ALL" || course.level === levelFilter;
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "published" ? course.isPublished : !course.isPublished);
      return matchesQuery && matchesLevel && matchesStatus;
    });
  }, [courses, query, levelFilter, statusFilter]);

  return (
    <div className={styles.page}>
      <Header
        title="Courses"
        description="Create and manage your courses."
        action={
          <Button onClick={() => router.push("/admin/courses/new")}>
            <Plus size={16} />
            New course
          </Button>
        }
      />
      <div className={styles.content}>
        <div className={styles.toolbar}>
          <div className={styles.searchWrap}>
            <Search size={15} className={styles.searchIcon} />
            <Input
              className={styles.searchInput}
              placeholder="Search courses by title…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Select
            className={styles.filterSelect}
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as LevelFilter)}
            aria-label="Filter by level"
          >
            <option value="ALL">All levels</option>
            <option value="BEGINNER">Beginner</option>
            <option value="INTERMEDIATE">Intermediate</option>
            <option value="ADVANCED">Advanced</option>
          </Select>
          <Select
            className={styles.filterSelect}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            aria-label="Filter by status"
          >
            <option value="all">All</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </Select>
        </div>

        {filtered.length === 0 ? (
          <div className={styles.empty}>
            <BookOpen size={36} className={styles.emptyIcon} />
            <p className={styles.emptyTitle}>
              {courses.length === 0
                ? loaded
                  ? "No courses yet"
                  : "Loading courses…"
                : "No courses found"}
            </p>
            <p className={styles.emptyHint}>
              {courses.length === 0
                ? "Create your first course, then build its chapters and lessons in the builder."
                : "Try a different search or clear your filters."}
            </p>
          </div>
        ) : (
          <div className={styles.grid}>
            {filtered.map((course) => (
              <article key={course.id} className={styles.courseCard}>
                <div className={[styles.plate, toneFor(course.title)].join(" ")}>
                  <div className={styles.plateBadges}>
                    <Badge variant={LEVEL_BADGE_VARIANT[course.level]}>
                      {LEVEL_LABELS[course.level]}
                    </Badge>
                    {course.isPublished ? (
                      <Badge variant="success">Published</Badge>
                    ) : (
                      <Badge>Draft</Badge>
                    )}
                  </div>
                  <h3 className={styles.plateTitle}>{course.title}</h3>
                </div>
                <div className={styles.cardBody}>
                  <p className={styles.cardDescription}>{course.description}</p>
                  <div className={styles.metaRow}>
                    <span className={styles.metaItem}>
                      <BookOpen size={14} />
                      {course.chapters} chapters
                    </span>
                    <span className={styles.metaItem}>
                      <Users size={14} />
                      {formatNumber(course.enrolled)} enrolled
                    </span>
                  </div>
                </div>
                <div className={styles.cardFooter}>
                  {course.isFree ? (
                    <Badge variant="success">Free</Badge>
                  ) : (
                    <span className={styles.price}>
                      {formatCurrency(course.price)}
                    </span>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push(`/admin/courses/${course.id}`)}
                  >
                    Edit
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
