import Link from "next/link";
import type { TopicDTO } from "@/lib/topic-types";
import { topicHref } from "@/lib/topic-types";
import styles from "./TopicChips.module.css";

/* The shared "related course" chip (feedback §1) — the same control on course
 * cards, community posts and webinar entries. A chip whose topic has a course
 * deep-links to it; otherwise it falls back to the tag feed.
 *
 * Design: quiet outline + a 6px colour dot from the topic (DESIGN.md §1 and §4).
 * No ember, no fill — the chip is a signpost, not an announcement.
 *
 * No hooks, so this renders inside both server and client components. */

interface Props {
  topics: TopicDTO[];
  /** Prefixes chips that point at a course, so the link's purpose is legible. */
  showCourseLabel?: boolean;
  className?: string;
}

export function TopicChips({ topics, showCourseLabel = false, className = "" }: Props) {
  if (topics.length === 0) return null;

  return (
    <ul className={[styles.row, className].filter(Boolean).join(" ")}>
      {topics.map((topic) => (
        <li key={topic.slug}>
          <Link
            href={topicHref(topic)}
            className={styles.chip}
            title={
              topic.course
                ? `Related course: ${topic.course.title}`
                : (topic.description ?? `Posts tagged #${topic.slug}`)
            }
          >
            <span
              className={styles.dot}
              style={topic.color ? { background: topic.color } : undefined}
              aria-hidden
            />
            {showCourseLabel && topic.course && <span className={styles.kicker}>Course</span>}
            {topic.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
