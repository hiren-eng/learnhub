import Link from "next/link";
import { getTrendingTags } from "@/lib/community";
import styles from "./Widgets.module.css";

export async function TrendingTags({ limit = 8 }: { limit?: number }) {
  const tags = await getTrendingTags(limit);
  if (tags.length === 0) return null;

  return (
    <section className={styles.section}>
      <h2 className={styles.sectionHead}>
        Trending
        <span className={styles.sectionMeta}>Last 30 days</span>
      </h2>
      <ul className={styles.tagList}>
        {tags.map((t) => (
          <li key={t.tag}>
            <Link href={`/community?tag=${encodeURIComponent(t.tag)}`} className={styles.tagRow}>
              <span className={styles.tagName}>#{t.tag}</span>
              <span className={styles.tagCount}>{t.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
