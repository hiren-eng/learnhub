import type { CommunityDTO } from "@/lib/community-types";
import { formatNumber } from "@/lib/utils";
import styles from "./Widgets.module.css";

/** Rail section — no card chrome: an eyebrow, a rule, then content (DESIGN.md §3). */
export function AboutCard({
  community,
  stats,
}: {
  community: CommunityDTO;
  stats: { members: number; posts: number; online: number };
}) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionHead}>About</h2>

      <dl className={styles.stats}>
        <div className={styles.statRow}>
          <dt className={styles.statLabel}>Members</dt>
          <dd className={styles.statValue}>{formatNumber(stats.members)}</dd>
        </div>
        <div className={styles.statRow}>
          <dt className={styles.statLabel}>Posts</dt>
          <dd className={styles.statValue}>{formatNumber(stats.posts)}</dd>
        </div>
        <div className={styles.statRow}>
          <dt className={styles.statLabel}>Online now</dt>
          <dd className={styles.statValue}>
            {stats.online > 0 && <span className={styles.onlineDot} aria-hidden />}
            {formatNumber(stats.online)}
          </dd>
        </div>
      </dl>

      {community.description && <p className={styles.aboutDesc}>{community.description}</p>}
    </section>
  );
}
