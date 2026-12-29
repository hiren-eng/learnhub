import Link from "next/link";
import { Lock, PlayCircle } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { TopicChips } from "@/components/TopicChips";
import type { WebinarDTO } from "@/lib/webinar-types";
import { formatDuration, formatSessionDate, formatSessionTime } from "@/lib/webinar-types";
import { formatCurrency, initials } from "@/lib/utils";
import styles from "./SessionRow.module.css";

/* One row of the schedule — a scrollable list, not a calendar grid (feedback
 * §5). Upcoming rows carry a single "Register" CTA that goes to the session's
 * own landing page, which is where the lead capture lives; past rows carry the
 * replay, which is members-only.
 *
 * The same row renders the home page's upcoming-workshop strip, so the two can
 * never drift apart. */

export function SessionRow({ webinar }: { webinar: WebinarDTO }) {
  const dateLabel = formatSessionDate(webinar.startsAt);
  const timeLabel = formatSessionTime(webinar.startsAt);

  return (
    <article className={styles.row}>
      <div className={styles.when}>
        <span className={styles.date}>{dateLabel}</span>
        <span className={styles.time}>{timeLabel}</span>
        <span className={styles.duration}>{formatDuration(webinar.durationMins)}</span>
      </div>

      <div className={styles.body}>
        <h3 className={styles.title}>
          <Link href={`/workshops/${webinar.slug}`}>{webinar.title}</Link>
        </h3>

        {webinar.hosts.length > 0 && (
          <p className={styles.hosts}>
            <span className={styles.hostFaces}>
              {webinar.hosts.map((h) => (
                <Avatar
                  key={h.id}
                  src={h.image ?? undefined}
                  initials={initials(h.name)}
                  size="sm"
                  className={styles.hostFace}
                />
              ))}
            </span>
            with {webinar.hosts.map((h) => h.name).join(" & ")}
          </p>
        )}

        {webinar.summary && <p className={styles.summary}>{webinar.summary}</p>}

        {webinar.topics.length > 0 && (
          <TopicChips topics={webinar.topics} className={styles.chips} />
        )}
      </div>

      <div className={styles.action}>
        {webinar.isPast ? <ReplayAction webinar={webinar} /> : <RegisterAction webinar={webinar} />}
      </div>
    </article>
  );
}

function RegisterAction({ webinar }: { webinar: WebinarDTO }) {
  return (
    <>
      <p className={styles.price}>
        {webinar.isFree ? <Badge variant="success">Free</Badge> : formatCurrency(webinar.price)}
      </p>
      {webinar.isFull ? (
        <span className={styles.full}>Fully booked</span>
      ) : (
        <Link href={`/workshops/${webinar.slug}`} className={styles.cta}>
          Register
        </Link>
      )}
      {/* Only a capped session gets a seats line — no manufactured urgency on
          an uncapped free one. */}
      {webinar.seatsLeft !== null && !webinar.isFull && (
        <span className={styles.seats}>
          {webinar.registrationsCount}/{webinar.capacity} registered
        </span>
      )}
    </>
  );
}

function ReplayAction({ webinar }: { webinar: WebinarDTO }) {
  if (!webinar.hasReplay) {
    return <span className={styles.quiet}>Replay coming soon</span>;
  }
  // Replays are the retention incentive for joining: members only, never public.
  if (!webinar.replayUrl) {
    return (
      <Link href={`/login?callbackUrl=${encodeURIComponent("/webinars")}`} className={styles.gated}>
        <Lock />
        Sign in to watch
      </Link>
    );
  }
  return (
    <a href={webinar.replayUrl} target="_blank" rel="noopener noreferrer" className={styles.cta}>
      <PlayCircle />
      Watch replay
    </a>
  );
}
