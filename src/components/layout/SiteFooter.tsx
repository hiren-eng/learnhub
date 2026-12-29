import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { BRAND } from "@/lib/site-content";
import styles from "./SiteFooter.module.css";

/* The public footer. Navigation only — the closing CTA belongs to the page
 * above it, so the footer never introduces a competing action. */

const COLUMNS: { heading: string; links: { label: string; href: string }[] }[] = [
  {
    heading: "Learn",
    links: [
      { label: "Courses", href: "/courses" },
      { label: "Webinars & workshops", href: "/webinars" },
      { label: "Pricing", href: "/pricing" },
    ],
  },
  {
    heading: "Community",
    links: [
      { label: "Member community", href: "/community" },
      { label: "Sign in", href: "/login" },
      { label: "Create an account", href: "/register" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Link href="/" className={styles.wordmark} aria-label="hirenspeaks — home">
            <Wordmark height={26} />
          </Link>
          <p className={styles.tagline}>{BRAND.tagline}</p>
        </div>

        <nav className={styles.columns} aria-label="Footer">
          {COLUMNS.map((col) => (
            <div key={col.heading} className={styles.column}>
              <h2 className={styles.columnHead}>{col.heading}</h2>
              <ul className={styles.list}>
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className={styles.link}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className={styles.baseline}>
        <p>
          © {new Date().getFullYear()} {BRAND.name}
        </p>
      </div>
    </footer>
  );
}
