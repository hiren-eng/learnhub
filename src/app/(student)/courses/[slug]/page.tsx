import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Headphones,
  HelpCircle,
  Layers,
  Users,
  Video,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { getCourseDetail, getEnrollment, getInstructors } from "@/lib/student";
import { resolveTopics } from "@/lib/topics";
import { enrolmentLabel } from "@/lib/site-content";
import { formatCurrency, initials } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { TopicChips } from "@/components/TopicChips";
import { EnrollButton } from "./EnrollButton";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

// Stable low-saturation tonal ground per course (DESIGN.md — no rainbow plates).
const TONES = ["tone0", "tone1", "tone2", "tone3"] as const;

function toneFor(slug: string) {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  return TONES[hash % TONES.length];
}

function formatLevel(level: string) {
  return level.charAt(0) + level.slice(1).toLowerCase();
}

function formatMinutes(total: number) {
  if (total <= 0) return null;
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

function LessonIcon({ type }: { type: string }) {
  switch (type) {
    case "VIDEO":
      return <Video size={15} />;
    case "AUDIO":
      return <Headphones size={15} />;
    case "QUIZ":
      return <HelpCircle size={15} />;
    default:
      return <FileText size={15} />;
  }
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = await getCourseDetail(slug);
  if (!course) notFound();

  const session = await auth();
  const [enrollment, instructors, topics] = await Promise.all([
    session?.user?.id ? getEnrollment(session.user.id, course.id) : null,
    getInstructors(course.instructorIds),
    resolveTopics(course.topicSlugs, 4),
  ]);

  const allLessons = course.chapters.flatMap((ch) => ch.lessons);
  const chapterCount = course.chapters.length;
  const lessonCount = allLessons.length;
  const totalMinutes = allLessons.reduce((n, l) => n + (l.duration ?? 0), 0);
  const durationLabel = formatMinutes(totalMinutes);
  const firstLessonId = allLessons[0]?.id ?? null;
  const firstFreeLessonId = allLessons.find((l) => l.isFree)?.id ?? null;
  const isFree = course.isFree || course.price === 0;
  const toneClass = styles[toneFor(slug)];

  return (
    <div className={styles.container}>
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <Link href="/courses" className={styles.breadcrumbLink}>
          Courses
        </Link>
        <ChevronRight size={14} />
        <span className={styles.breadcrumbCurrent}>{course.title}</span>
      </nav>

      <div className={styles.layout}>
        <div className={styles.main}>
          <div className={styles.badges}>
            <Badge variant="outline">{formatLevel(course.level)}</Badge>
          </div>

          <h1 className={styles.title}>{course.title}</h1>

          {instructors.length > 0 && (
            <p className={styles.byline}>
              <span className={styles.bylineFaces}>
                {instructors.map((i) => (
                  <Avatar
                    key={i.id}
                    src={i.image ?? undefined}
                    initials={initials(i.name)}
                    size="sm"
                    className={styles.bylineFace}
                  />
                ))}
              </span>
              <span>
                Taught by <strong>{instructors.map((i) => i.name).join(" & ")}</strong>
              </span>
            </p>
          )}

          {course.description && (
            <p className={styles.description}>{course.description}</p>
          )}

          {topics.length > 0 && <TopicChips topics={topics} className={styles.topics} />}

          <div className={styles.metaRow}>
            <span className={styles.metaItem}>
              <Layers size={15} />
              {chapterCount} {chapterCount === 1 ? "chapter" : "chapters"}
            </span>
            <span className={styles.metaItem}>
              <BookOpen size={15} />
              {lessonCount} {lessonCount === 1 ? "lesson" : "lessons"}
            </span>
            {durationLabel && (
              <span className={styles.metaItem}>
                <Clock size={15} />
                {durationLabel} total
              </span>
            )}
            <span className={styles.metaItem}>
              <Users size={15} />
              {enrolmentLabel(course._count.enrollments)}
            </span>
          </div>

          <section className={styles.contentSection}>
            <h2 className={styles.sectionTitle}>Course content</h2>
            {course.chapters.length === 0 ? (
              <p className={styles.noContent}>
                The curriculum for this course hasn&apos;t been published yet.
              </p>
            ) : (
              <div className={styles.chapterList}>
                {course.chapters.map((chapter, i) => (
                  <details key={chapter.id} className={styles.chapter} open={i === 0}>
                    <summary className={styles.chapterSummary}>
                      <ChevronDown size={16} className={styles.chapterChevron} />
                      <span className={styles.chapterTitle}>{chapter.title}</span>
                      <span className={styles.chapterCount}>
                        {chapter.lessons.length}{" "}
                        {chapter.lessons.length === 1 ? "lesson" : "lessons"}
                      </span>
                    </summary>
                    <ul className={styles.lessonList}>
                      {chapter.lessons.map((lesson) => (
                        <li key={lesson.id} className={styles.lessonRow}>
                          <span className={styles.lessonIcon}>
                            <LessonIcon type={lesson.type} />
                          </span>
                          <span className={styles.lessonTitle}>{lesson.title}</span>
                          {lesson.isFree && <Badge variant="outline">Preview</Badge>}
                          {lesson.duration != null && lesson.duration > 0 && (
                            <span className={styles.lessonDuration}>
                              {lesson.duration}m
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className={styles.sidebar}>
          <div className={styles.enrollCard}>
            <div className={[styles.preview, toneClass].join(" ")}>
              {course.thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={course.thumbnail} alt="" className={styles.previewImg} />
              ) : (
                <>
                  {topics[0] && <span className={styles.previewEyebrow}>{topics[0].label}</span>}
                  <span className={styles.previewTitle}>{course.title}</span>
                </>
              )}
            </div>
            <div className={styles.enrollBody}>
              <div className={styles.priceLine}>
                {isFree ? (
                  <span className={styles.priceFree}>Free</span>
                ) : (
                  <>
                    <span className={styles.priceAmount}>
                      {formatCurrency(course.price)}
                    </span>
                    <span className={styles.priceNote}>one-time payment</span>
                  </>
                )}
              </div>

              <EnrollButton
                courseId={course.id}
                isFree={isFree}
                enrolled={Boolean(enrollment)}
                firstLessonId={firstLessonId}
                firstFreeLessonId={firstFreeLessonId}
                price={course.price}
              />

              <ul className={styles.perks}>
                <li className={styles.perk}>
                  <Check size={15} />
                  Full lifetime access
                </li>
                <li className={styles.perk}>
                  <Check size={15} />
                  Learn at your own pace
                </li>
                <li className={styles.perk}>
                  <Check size={15} />
                  Certificate of completion
                </li>
                <li className={styles.perk}>
                  <Check size={15} />
                  {lessonCount} {lessonCount === 1 ? "lesson" : "lessons"} across{" "}
                  {chapterCount} {chapterCount === 1 ? "chapter" : "chapters"}
                </li>
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
