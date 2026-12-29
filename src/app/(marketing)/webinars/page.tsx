import Link from "next/link";
import type { Metadata } from "next";
import { CalendarClock, Lock } from "lucide-react";
import { SessionRow } from "@/components/marketing/SessionRow";
import { auth } from "@/lib/auth";
import { BRAND } from "@/lib/site-content";
import { canWatchReplays, getPastWebinars, getUpcomingWebinars } from "@/lib/webinars";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Webinars & workshops — ${BRAND.name}`,
  description:
    "Live sessions on SEO, AEO and GEO with Hiren and Abhishek. Register for what's next; members can watch every past session.",
};

/* A scrollable list, not a calendar grid (feedback §5).
 *
 * Upcoming sessions sit above past ones. Registration always happens on the
 * session's own landing page — that page is the ad destination and the lead
 * capture, so there is exactly one place a registration can come from.
 *
 * Past sessions are listed publicly (they are proof the programme is real) but
 * the replay itself is behind a member login: a retention incentive for
 * joining, and passive content depth with no new production. */

export default async function WebinarsPage() {
  const session = await auth();
  const canWatch = canWatchReplays(session?.user?.id ? { id: session.user.id } : null);

  const [upcoming, past] = await Promise.all([
    getUpcomingWebinars(20),
    getPastWebinars(20, canWatch),
  ]);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Live sessions</p>
        <h1 className={styles.title}>Webinars &amp; workshops</h1>
        <p className={styles.lead}>
          Working sessions rather than talks — we open the tools, run the audit and
          answer questions live. Registration is required for every session,
          including the free ones.
        </p>
      </header>

      <section className={styles.section} aria-labelledby="upcoming-heading">
        <h2 className={styles.sectionHead} id="upcoming-heading">
          Upcoming
        </h2>
        {upcoming.length === 0 ? (
          <div className={styles.empty}>
            <CalendarClock size={24} strokeWidth={1.5} />
            <p className={styles.emptyTitle}>Nothing scheduled just yet</p>
            <p className={styles.emptyBody}>
              The next session is being set. Join the community and you&apos;ll get the
              date before it goes out anywhere else.
            </p>
            <Link href="/community" className={styles.emptyLink}>
              Go to the community
            </Link>
          </div>
        ) : (
          <div className={styles.list}>
            {upcoming.map((w) => (
              <SessionRow key={w.id} webinar={w} />
            ))}
          </div>
        )}
      </section>

      {past.length > 0 && (
        <section className={styles.section} aria-labelledby="past-heading">
          <div className={styles.sectionHeadRow}>
            <h2 className={styles.sectionHead} id="past-heading">
              Past sessions
            </h2>
            {!canWatch && (
              <p className={styles.gateNote}>
                <Lock />
                Replays are for members
              </p>
            )}
          </div>
          <div className={styles.list}>
            {past.map((w) => (
              <SessionRow key={w.id} webinar={w} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
