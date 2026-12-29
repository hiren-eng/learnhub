import Link from "next/link";
import { redirect } from "next/navigation";
import { GraduationCap, Play } from "lucide-react";
import { auth } from "@/lib/auth";
import { BRAND } from "@/lib/site-content";
import { getMyCourses, type MyCourse } from "@/lib/student";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Progress } from "@/components/ui/Progress";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export const metadata = { title: `My learning — ${BRAND.name}` };

// Stable low-saturation tonal ground per course (DESIGN.md — no rainbow plates).
const TONES = [styles.tone0, styles.tone1, styles.tone2, styles.tone3, styles.tone4];

function toneClass(slug: string): string {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  return TONES[hash % TONES.length];
}

function resumeHref(item: MyCourse): string {
  return item.resumeLessonId
    ? `/learn/${item.course.id}/${item.resumeLessonId}`
    : `/courses/${item.course.slug}`;
}

export default async function MyLearningPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const items = await getMyCourses(session.user.id);
  const hero = items.find((i) => i.status !== "COMPLETED" && i.resumeLessonId);

  return (
    <div className={styles.page}>
      <div className={styles.headerRow}>
        <div>
          <p className={styles.eyebrow}>Learning</p>
          <h1 className={styles.title}>My learning</h1>
          <p className={styles.subtitle}>Pick up where you left off.</p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>
            <GraduationCap />
          </div>
          <p className={styles.emptyText}>You haven&apos;t enrolled in any courses yet</p>
          <p className={styles.emptyHint}>
            Browse the catalog and start learning something new today.
          </p>
          <Link href="/courses">
            <Button variant="primary" size="lg">Explore courses</Button>
          </Link>
        </div>
      ) : (
        <>
          {hero && (
            <section className={styles.hero}>
              <div className={`${styles.heroThumb} ${toneClass(hero.course.slug)}`}>
                <span className={styles.heroThumbTitle}>{hero.course.title}</span>
              </div>
              <div className={styles.heroBody}>
                <span className={styles.heroKicker}>Continue learning</span>
                <h2 className={styles.heroTitle}>{hero.course.title}</h2>
                <div className={styles.heroProgress}>
                  <Progress value={hero.progressPct} />
                  <span className={styles.heroProgressLabel}>
                    {hero.completedLessons} of {hero.totalLessons} lessons
                  </span>
                </div>
                <div className={styles.heroActions}>
                  <Link href={resumeHref(hero)}>
                    <Button variant="primary" size="lg" className={styles.heroBtn}>
                      <Play className={styles.btnIcon} />
                      Continue
                    </Button>
                  </Link>
                </div>
              </div>
            </section>
          )}

          <div className={styles.grid}>
            {items.map((item) => {
              const completed = item.status === "COMPLETED";
              return (
                <article key={item.course.id} className={styles.card}>
                  <div className={`${styles.cardThumb} ${toneClass(item.course.slug)}`}>
                    <span className={styles.cardThumbTitle}>{item.course.title}</span>
                    {completed && (
                      <div className={styles.completedBadge}>
                        <Badge variant="success">Completed ✓</Badge>
                      </div>
                    )}
                  </div>
                  <div className={styles.cardBody}>
                    <div className={styles.cardProgressRow}>
                      <Progress value={item.progressPct} className={styles.cardProgress} />
                      <span className={styles.cardPct}>{item.progressPct}%</span>
                    </div>
                    <p className={styles.cardLessons}>
                      {item.completedLessons}/{item.totalLessons} lessons
                    </p>
                  </div>
                  <div className={styles.cardFooter}>
                    <Link href={resumeHref(item)}>
                      {completed ? (
                        <Button variant="outline" size="sm">Review course</Button>
                      ) : (
                        <Button variant="primary" size="sm">Continue</Button>
                      )}
                    </Link>
                    <Link href={`/courses/${item.course.slug}`} className={styles.detailsLink}>
                      View details
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
