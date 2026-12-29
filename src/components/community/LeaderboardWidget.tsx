import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { getLeaderboard } from "@/lib/community";
import { initials } from "@/lib/utils";
import styles from "./Widgets.module.css";

export async function LeaderboardWidget({
  period = "week",
  take = 5,
}: {
  period?: "week" | "month" | "all";
  take?: number;
}) {
  const { rows } = await getLeaderboard(period, take);
  const label = period === "week" ? "This week" : period === "month" ? "This month" : "All time";

  return (
    <section className={styles.section}>
      <h2 className={styles.sectionHead}>
        Leaderboard
        <span className={styles.sectionMeta}>{label}</span>
      </h2>

      {rows.length === 0 ? (
        <p className={styles.empty}>Post, comment or finish a lesson to get on the board.</p>
      ) : (
        <ol className={styles.lbList}>
          {rows.map((r) => (
            <li key={r.user.id}>
              <Link href={`/community/members/${r.user.id}`} className={styles.lbRow}>
                {/* Rank is data — mono and tabular; the top three lead on weight, not colour (§1). */}
                <span className={[styles.rank, r.rank <= 3 ? styles.rankTop : ""].join(" ")}>{r.rank}</span>
                <Avatar src={r.user.image ?? undefined} initials={initials(r.user.name)} size="sm" />
                <span className={styles.lbName}>{r.user.name}</span>
                <span className={styles.lbPoints}>{r.points.toLocaleString("en-US")}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}

      <Link href="/community/leaderboard" className={styles.sectionLink}>
        See full leaderboard →
      </Link>
    </section>
  );
}
