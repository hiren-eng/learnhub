import { FAQ } from "@/lib/site-content";
import styles from "./FaqList.module.css";

/* One FAQ, two placements. The pricing page shows every question; the home page
 * shows the subset cold traffic asks (feedback §7.8 — reuse the copy, don't
 * write a second set). Native <details> so it works before hydration and
 * announces its state to screen readers without any JS of ours. */

export function FaqList({ homeOnly = false }: { homeOnly?: boolean }) {
  const items = homeOnly ? FAQ.filter((f) => f.onHome) : FAQ;
  if (items.length === 0) return null;

  return (
    <dl className={styles.list}>
      {items.map((item) => (
        <div key={item.q} className={styles.row}>
          <details className={styles.details}>
            <summary className={styles.summary}>
              <dt className={styles.question}>{item.q}</dt>
              <span className={styles.marker} aria-hidden />
            </summary>
            <dd className={styles.answer}>{item.a}</dd>
          </details>
        </div>
      ))}
    </dl>
  );
}
