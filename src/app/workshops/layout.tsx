import styles from "./layout.module.css";

/* Workshop landing pages are ad destinations, not part of the site.
 *
 * No navigation, no footer, no session provider — the only way off the page is
 * the register CTA (feedback §6). That is why they live outside the (marketing)
 * group rather than inheriting its shell. */

export default function WorkshopLayout({ children }: { children: React.ReactNode }) {
  return <div className={styles.shell}>{children}</div>;
}
