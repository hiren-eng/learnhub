import Link from "next/link";
import { GraduationCap } from "lucide-react";
import type { BadgeDTO } from "@/lib/badges";
import styles from "./MemberBadges.module.css";

/* Completion badges on a member profile.
 *
 * Quiet by design (DESIGN.md §1 and §5): a hairline chip with the track's
 * colour dot, never an ember fill. What makes a badge feel earned is that not
 * everyone has one — not how loud it is. */

export function MemberBadges({ badges, isSelf }: { badges: BadgeDTO[]; isSelf?: boolean }) {
  if (badges.length === 0) return null;

  return (
    <section className={styles.section} aria-label="Course badges">
      <h2 className={styles.head}>{isSelf ? "Your badges" : "Badges"}</h2>
      <ul className={styles.row}>
        {badges.map((badge) => {
          const inner = (
            <>
              <GraduationCap className={styles.icon} />
              <span
                className={styles.dot}
                style={badge.color ? { background: badge.color } : undefined}
                aria-hidden
              />
              {badge.label}
            </>
          );
          return (
            <li key={badge.key}>
              {badge.href ? (
                <Link href={badge.href} className={styles.badge} title={badge.detail}>
                  {inner}
                </Link>
              ) : (
                <span className={styles.badge} title={badge.detail}>
                  {inner}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
