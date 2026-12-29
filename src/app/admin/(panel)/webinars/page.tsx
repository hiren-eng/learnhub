import { db } from "@/lib/db";
import { getTopics } from "@/lib/topics";
import { WebinarsClient, type AdminWebinar, type HostOption } from "./WebinarsClient";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export const metadata = { title: "Webinars — Admin" };

/* The schedule behind /webinars and every workshop landing page.
 *
 * Sessions are rows, so running a new workshop — including its ad destination,
 * its OG preview and its registration list — never needs a deploy. */

export default async function AdminWebinarsPage() {
  const [rows, staff, topics, regCounts] = await Promise.all([
    db.webinar.findMany({ orderBy: { startsAt: "desc" } }).catch(() => []),
    db.user
      .findMany({
        where: { role: { in: ["ADMIN", "INSTRUCTOR"] } },
        select: { id: true, name: true, email: true },
        orderBy: { name: "asc" },
      })
      .catch(() => []),
    getTopics(),
    // Confirmed seats and unpaid leads counted apart: a paid session keeps the
    // people who dropped out of checkout in the list (they're worth a call),
    // but they are not seats and must never inflate the capacity figure.
    db.webinarRegistration
      .groupBy({ by: ["webinarId", "status"], _count: { _all: true } })
      .catch(() => [] as { webinarId: string; status: string; _count: { _all: number } }[]),
  ]);

  const confirmed = new Map<string, number>();
  const unpaid = new Map<string, number>();
  for (const row of regCounts) {
    const target = row.status === "CONFIRMED" ? confirmed : unpaid;
    target.set(row.webinarId, (target.get(row.webinarId) ?? 0) + row._count._all);
  }

  const webinars: AdminWebinar[] = rows.map((w) => ({
    id: w.id,
    title: w.title,
    slug: w.slug,
    summary: w.summary,
    promise: w.promise,
    startsAt: w.startsAt.toISOString(),
    durationMins: w.durationMins,
    hostIds: w.hostIds,
    isFree: w.isFree,
    price: w.price,
    capacity: w.capacity,
    registrationsCount: confirmed.get(w.id) ?? 0,
    unpaidCount: unpaid.get(w.id) ?? 0,
    replayUrl: w.replayUrl,
    isPublished: w.isPublished,
    topicSlugs: w.topicSlugs,
    ogImage: w.ogImage,
  }));

  const hosts: HostOption[] = staff.map((s) => ({
    id: s.id,
    name: s.name ?? s.email,
  }));

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Webinars &amp; workshops</h1>
          <p className={styles.subtitle}>
            Each published session gets its own landing page at
            <code> /workshops/&lt;slug&gt;</code> — that URL is what the ads point at.
          </p>
        </div>
      </header>

      <WebinarsClient
        initial={webinars}
        hosts={hosts}
        topics={topics.map((t) => ({ slug: t.slug, label: t.label }))}
      />
    </div>
  );
}
