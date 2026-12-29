import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { getCommunityWins } from "@/lib/site";
import { initials } from "@/lib/utils";
import styles from "./WinsStrip.module.css";

/* Social proof pulled live from the Community "Wins" space — the same strip on
 * the home page and beside the price (feedback §4 and §7.6: one mechanism,
 * reused). Nothing here is hardcoded: until members post real wins the strip
 * renders nothing at all rather than showing invented testimonials.
 *
 * "Rotating" is a swipeable scroll-snap rail rather than a timed carousel —
 * readers control the pace, and it degrades to a plain list without JS. */

interface Props {
  heading?: string;
  take?: number;
}

export async function WinsStrip({ heading = "From the community", take = 6 }: Props) {
  const wins = await getCommunityWins(take);
  if (wins.length === 0) return null;

  return (
    <section className={styles.section} aria-labelledby="wins-heading">
      <h2 className={styles.heading} id="wins-heading">
        {heading}
      </h2>
      <ul className={styles.rail}>
        {wins.map((win) => (
          <li key={win.id} className={styles.item}>
            <Link href={`/community/post/${win.id}`} className={styles.card}>
              <p className={styles.quote}>{win.excerpt}</p>
              <p className={styles.author}>
                <Avatar src={win.author.image ?? undefined} initials={initials(win.author.name)} size="sm" />
                {win.author.name}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
