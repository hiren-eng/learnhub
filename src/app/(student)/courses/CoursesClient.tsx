"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, GraduationCap, Search } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { TopicChips } from "@/components/TopicChips";
import { enrolmentLabel } from "@/lib/site-content";
import type { CatalogCourse } from "@/lib/student";
import type { TopicDTO } from "@/lib/topic-types";
import { formatCurrency, initials } from "@/lib/utils";
import styles from "./page.module.css";

export type CatalogItem = CatalogCourse & { topics: TopicDTO[] };

// A stable, low-saturation tonal ground per course — a quiet identity, not a
// rainbow placeholder (DESIGN.md).
const TONES = [styles.tone0, styles.tone1, styles.tone2, styles.tone3];

function toneFor(slug: string) {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  return TONES[hash % TONES.length];
}

function formatLevel(level: string) {
  return level.charAt(0) + level.slice(1).toLowerCase();
}

/** Name + photo, because this audience buys the person as much as the syllabus. */
function Byline({ instructors }: { instructors: CatalogCourse["instructors"] }) {
  if (instructors.length === 0) return null;
  return (
    <p className={styles.byline}>
      <span className={styles.bylineFaces}>
        {instructors.slice(0, 2).map((i) => (
          <Avatar key={i.id} src={i.image ?? undefined} initials={initials(i.name)} size="sm" className={styles.bylineFace} />
        ))}
      </span>
      <span className={styles.bylineNames}>
        {instructors.slice(0, 2).map((i) => i.name).join(" & ")}
        {instructors.length > 2 && ` +${instructors.length - 2}`}
      </span>
    </p>
  );
}

export function CoursesClient({ courses, tracks }: { courses: CatalogItem[]; tracks: TopicDTO[] }) {
  const [search, setSearch] = useState("");
  const [track, setTrack] = useState("all");
  const [level, setLevel] = useState("all");

  // Only offer a track that something in the catalog actually sits in, plus
  // any legacy `category` values not yet migrated to the taxonomy.
  const trackOptions = useMemo(() => {
    const used = new Set(courses.flatMap((c) => c.topicSlugs));
    const fromTaxonomy = tracks
      .filter((t) => used.has(t.slug))
      .map((t) => ({ value: t.slug, label: t.label }));
    const legacy = Array.from(
      new Set(
        courses
          .filter((c) => c.topicSlugs.length === 0 && c.category)
          .map((c) => c.category as string)
      )
    )
      .sort()
      .map((c) => ({ value: `category:${c}`, label: c }));
    return [...fromTaxonomy, ...legacy];
  }, [courses, tracks]);

  const levels = useMemo(() => Array.from(new Set(courses.map((c) => c.level))).sort(), [courses]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      if (q && !`${c.title} ${c.description ?? ""}`.toLowerCase().includes(q)) return false;
      if (track !== "all") {
        const matches = track.startsWith("category:")
          ? c.category === track.slice("category:".length)
          : c.topicSlugs.includes(track);
        if (!matches) return false;
      }
      if (level !== "all" && c.level !== level) return false;
      return true;
    });
  }, [courses, search, track, level]);

  if (courses.length === 0) {
    return (
      <div className={styles.empty}>
        <div className={styles.emptyIcon}>
          <GraduationCap size={26} strokeWidth={1.5} />
        </div>
        <h2 className={styles.emptyTitle}>The catalog opens shortly</h2>
        <p className={styles.emptyText}>
          The SEO, AEO and GEO tracks are being finalised. Join the community and
          you&apos;ll hear the moment the first one is live.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className={styles.filters}>
        <div className={styles.searchWrap}>
          <Search size={16} className={styles.searchIcon} />
          <Input
            type="search"
            placeholder="Search courses…"
            aria-label="Search courses"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={styles.searchInput}
          />
        </div>
        {trackOptions.length > 1 && (
          <Select
            aria-label="Filter by track"
            value={track}
            onChange={(e) => setTrack(e.target.value)}
            className={styles.filterSelect}
          >
            <option value="all">All tracks</option>
            {trackOptions.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        )}
        {levels.length > 1 && (
          <Select
            aria-label="Filter by level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className={styles.filterSelect}
          >
            <option value="all">All levels</option>
            {levels.map((l) => (
              <option key={l} value={l}>
                {formatLevel(l)}
              </option>
            ))}
          </Select>
        )}
      </div>

      <p className={styles.resultCount}>
        {filtered.length} {filtered.length === 1 ? "course" : "courses"}
      </p>

      {filtered.length === 0 ? (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>
            <Search size={26} strokeWidth={1.5} />
          </div>
          <h2 className={styles.emptyTitle}>No courses match your filters</h2>
          <p className={styles.emptyText}>Try a different search term or clear the filters.</p>
        </div>
      ) : (
        <div className={styles.grid}>
          {filtered.map((course) => (
            <article key={course.id} className={styles.card}>
              <Link href={`/courses/${course.slug}`} className={styles.cardLink}>
                <div className={[styles.plate, toneFor(course.slug)].join(" ")}>
                  {course.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={course.thumbnail} alt="" className={styles.plateImg} />
                  ) : (
                    <>
                      {course.topics[0] && <span className={styles.plateEyebrow}>{course.topics[0].label}</span>}
                      <span className={styles.plateTitle}>{course.title}</span>
                    </>
                  )}
                  <span className={styles.plateBadge}>
                    <Badge variant="outline">{formatLevel(course.level)}</Badge>
                  </span>
                </div>
              </Link>

              <div className={styles.cardBody}>
                {/* The plate already carries the title unless an image replaced it. */}
                {course.thumbnail && (
                  <h3 className={styles.cardTitle}>
                    <Link href={`/courses/${course.slug}`}>{course.title}</Link>
                  </h3>
                )}
                <Byline instructors={course.instructors} />
                {course.description && <p className={styles.cardDesc}>{course.description}</p>}

                {course.topics.length > 0 && (
                  <TopicChips topics={course.topics} className={styles.cardChips} />
                )}

                <div className={styles.metaRow}>
                  <span className={styles.metaItem}>
                    <BookOpen size={14} />
                    {course.lessonCount} {course.lessonCount === 1 ? "lesson" : "lessons"}
                  </span>
                  <span className={styles.metaDot}>·</span>
                  {/* Cohort language below launch volume — never a bare "0 enrolled". */}
                  <span className={styles.metaItem}>{enrolmentLabel(course.enrollmentCount)}</span>
                </div>
                <div className={styles.priceRow}>
                  {course.isFree ? (
                    <Badge variant="success">Free</Badge>
                  ) : (
                    <span className={styles.price}>{formatCurrency(course.price)}</span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
