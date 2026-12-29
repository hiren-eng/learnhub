import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { FaqList } from "@/components/marketing/FaqList";
import { SessionRow } from "@/components/marketing/SessionRow";
import { TopicChips } from "@/components/TopicChips";
import { WinsStrip } from "@/components/marketing/WinsStrip";
import {
  AUDIENCE,
  AUTHORITY_STATS,
  BRAND,
  HERO,
  PRIMARY_CTA,
  enrolmentLabel,
} from "@/lib/site-content";
import { getFeaturedCourses, getFounders, getPlans } from "@/lib/site";
import { getTopicMap, resolveTopicsMany } from "@/lib/topics";
import { getUpcomingWebinars } from "@/lib/webinars";
import { formatCurrency, initials } from "@/lib/utils";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `${BRAND.name} — ${HERO.headline}`,
  description: HERO.subline,
  openGraph: {
    title: HERO.headline,
    description: HERO.subline,
    type: "website",
  },
};

/* The home page: where cold traffic from ads, YouTube and organic search lands.
 *
 * Sections 4, 5 and 6 (courses, workshops, community proof) all pull live from
 * the platform rather than being maintained by hand, so the page cannot go stale
 * when content changes (feedback §7, "Notes for dev team"). One headline for
 * both ICPs, one primary action, repeated at the foot. */

export default async function HomePage() {
  const [founders, courses, upcoming, plans, topicMap] = await Promise.all([
    getFounders(),
    getFeaturedCourses(3),
    getUpcomingWebinars(2),
    getPlans(),
    getTopicMap(),
  ]);

  const courseTopics = await resolveTopicsMany(courses.map((c) => c.topicSlugs), 2);
  const priceRange = plans.map((p) => p.price).sort((a, b) => a - b);

  return (
    <div className={styles.page}>
      {/* ── 1. Hero ───────────────────────────────────────────────────────── */}
      <section className={styles.hero}>
        <div className={styles.wrap}>
          <p className={styles.eyebrow}>SEO · AEO · GEO</p>
          <h1 className={styles.heroTitle}>{HERO.headline}</h1>
          <p className={styles.heroSubline}>{HERO.subline}</p>

          <div className={styles.heroActions}>
            <Link href={PRIMARY_CTA.href} className={styles.primaryCta}>
              {PRIMARY_CTA.label}
              <ArrowRight />
            </Link>
          </div>

          {/* Founders above the fold — this is a personal-brand platform, so the
              faces register before anything else does. */}
          {founders.length > 0 && (
            <ul className={styles.founders}>
              {founders.map((f) => {
                const inner = (
                  <>
                    <Avatar src={f.image ?? undefined} initials={initials(f.name)} size="lg" />
                    <span className={styles.founderText}>
                      <span className={styles.founderName}>{f.name}</span>
                      <span className={styles.founderRole}>{f.role}</span>
                    </span>
                  </>
                );
                return (
                  <li key={f.name} className={styles.founder}>
                    {f.href ? (
                      <Link href={f.href} className={styles.founderLink}>
                        {inner}
                      </Link>
                    ) : (
                      inner
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* ── 2. Authority strip ────────────────────────────────────────────── */}
      <section className={styles.authority}>
        <div className={styles.wrap}>
          <ul className={styles.stats}>
            {AUTHORITY_STATS.map((stat) => (
              <li key={stat.label} className={styles.stat}>
                <span className={styles.statValue}>{stat.value}</span>
                <span className={styles.statLabel}>{stat.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className={styles.wrap}>
        {/* ── 3. Who this is for ──────────────────────────────────────────── */}
        <section className={styles.section} aria-labelledby="who-heading">
          <h2 className={styles.sectionHead} id="who-heading">
            Who this is for
          </h2>
          <div className={styles.audience}>
            {AUDIENCE.map((block) => {
              const topic = topicMap.get(block.topicSlug);
              const href = topic?.course ? `/courses/${topic.course.slug}` : "/courses";
              return (
                <div key={block.key} className={styles.audienceBlock}>
                  <h3 className={styles.audienceTitle}>{block.title}</h3>
                  <p className={styles.audienceBody}>{block.body}</p>
                  <Link href={href} className={styles.textLink}>
                    {block.linkLabel}
                    <ArrowRight />
                  </Link>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── 4. Course preview — live from the catalog ───────────────────── */}
        {courses.length > 0 && (
          <section className={styles.section} aria-labelledby="courses-heading">
            <div className={styles.sectionHeadRow}>
              <h2 className={styles.sectionHead} id="courses-heading">
                The tracks
              </h2>
              <Link href="/courses" className={styles.sectionLink}>
                All courses
              </Link>
            </div>
            <div className={styles.courseGrid}>
              {courses.map((course, i) => (
                <article key={course.id} className={styles.courseCard}>
                  <h3 className={styles.courseTitle}>
                    <Link href={`/courses/${course.slug}`}>{course.title}</Link>
                  </h3>
                  {course.description && <p className={styles.courseDesc}>{course.description}</p>}
                  {courseTopics[i].length > 0 && (
                    <TopicChips topics={courseTopics[i]} className={styles.courseChips} />
                  )}
                  <p className={styles.courseMeta}>
                    <span>
                      {course.lessonCount} {course.lessonCount === 1 ? "lesson" : "lessons"}
                    </span>
                    <span className={styles.metaDot}>·</span>
                    <span>{enrolmentLabel(course.enrollmentCount)}</span>
                  </p>
                  <p className={styles.coursePrice}>
                    {course.isFree ? <Badge variant="success">Free</Badge> : formatCurrency(course.price)}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* ── 5. Upcoming workshops — live from /webinars ─────────────────── */}
        {upcoming.length > 0 && (
          <section className={styles.section} aria-labelledby="workshops-heading">
            <div className={styles.sectionHeadRow}>
              <h2 className={styles.sectionHead} id="workshops-heading">
                Next live sessions
              </h2>
              <Link href="/webinars" className={styles.sectionLink}>
                Full schedule
              </Link>
            </div>
            <div className={styles.sessionList}>
              {upcoming.map((w) => (
                <SessionRow key={w.id} webinar={w} />
              ))}
            </div>
          </section>
        )}

        {/* ── 6. Community proof — real posts, or nothing ─────────────────── */}
        <WinsStrip heading="Wins from the community" take={6} />

        {/* ── 7. Pricing teaser — no second comparison table ──────────────── */}
        <section className={styles.section} aria-labelledby="pricing-heading">
          <h2 className={styles.sectionHead} id="pricing-heading">
            Membership
          </h2>
          <div className={styles.pricingTeaser}>
            <p className={styles.teaserLead}>
              Two plans, the same access —{" "}
              {priceRange.length === 2
                ? `${formatCurrency(priceRange[0])} for six months or ${formatCurrency(priceRange[1])} for twelve.`
                : "you're choosing how long you want continued access, not which tier you're on."}{" "}
              Every course, the community, and every live session are included in both.
            </p>
            <Link href="/pricing" className={styles.textLink}>
              See full pricing
              <ArrowRight />
            </Link>
          </div>
        </section>

        {/* ── 8. FAQ — the same copy as /pricing ──────────────────────────── */}
        <section className={styles.section} aria-labelledby="faq-heading">
          <h2 className={styles.sectionHead} id="faq-heading">
            Questions
          </h2>
          <FaqList homeOnly />
        </section>
      </div>

      {/* ── 9. Footer CTA — the same action as the hero ───────────────────── */}
      <section className={styles.finalCta}>
        <div className={styles.wrap}>
          <h2 className={styles.finalTitle}>Start with the free courses</h2>
          <p className={styles.finalBody}>
            No card, no call. Take the first track, see whether the way we teach fits
            you, and decide about membership after.
          </p>
          <Link href={PRIMARY_CTA.href} className={styles.primaryCta}>
            {PRIMARY_CTA.label}
            <ArrowRight />
          </Link>
        </div>
      </section>
    </div>
  );
}
