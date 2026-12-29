import Link from "next/link";
import { redirect } from "next/navigation";
import { Trophy } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { ContentWithRail } from "@/components/community/ContentWithRail";
import { EmptyState } from "@/components/community/EmptyState";
import { LeaderboardTable } from "@/components/community/LeaderboardTable";
import { PointsGuide } from "@/components/community/PointsGuide";
import { getViewer } from "@/lib/community-access";
import { getLeaderboard } from "@/lib/community";
import type { PeriodKind } from "@/lib/gamification";
import type { LeaderboardRow } from "@/lib/community-types";
import { initials } from "@/lib/utils";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Leaderboard — LearnHub Community" };

const PERIODS: { id: PeriodKind; label: string; blurb: string }[] = [
  { id: "week", label: "This week", blurb: "Points earned since Monday." },
  { id: "month", label: "This month", blurb: "Points earned this calendar month." },
  { id: "all", label: "All time", blurb: "Every point ever earned." },
];

/** Top three, ranked by size and weight rather than medals. */
function TopThree({ rows, viewerId }: { rows: LeaderboardRow[]; viewerId: string }) {
  return (
    <ol className={styles.top} aria-label="Top three">
      {rows.map((r) => (
        <li
          key={r.user.id}
          className={[styles.topItem, r.rank === 1 ? styles.first : "", r.user.id === viewerId ? styles.topMe : ""].filter(Boolean).join(" ")}
        >
          <Link href={`/community/members/${r.user.id}`} className={styles.topLink}>
            <span className={styles.topRank}>{r.rank}</span>
            <span className={styles.topBody}>
              <span className={styles.topAvatarRow}>
                <Avatar src={r.user.image ?? undefined} initials={initials(r.user.name)} size="sm" />
                <span className={styles.topName}>{r.user.name}</span>
              </span>
              <span className={styles.topPoints}>{r.points.toLocaleString("en-US")} points</span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");

  const sp = await searchParams;
  const period: PeriodKind = sp.period === "month" || sp.period === "all" ? sp.period : "week";
  const { rows, viewer: me } = await getLeaderboard(period, 50, viewer.id);
  const meta = PERIODS.find((p) => p.id === period)!;

  const showTop = rows.length >= 3;
  const tableRows = showTop ? rows.slice(3) : rows;
  const meOutside = me && !rows.some((r) => r.user.id === viewer.id);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Leaderboard</p>
        <h1 className={styles.title}>Who&apos;s been showing up</h1>
        <p className={styles.standfirst}>{meta.blurb} Post, comment, react and finish lessons to climb.</p>
      </header>

      <nav className={styles.tabs} aria-label="Leaderboard period">
        {PERIODS.map((p) => (
          <Link
            key={p.id}
            href={p.id === "week" ? "/community/leaderboard" : `/community/leaderboard?period=${p.id}`}
            className={[styles.tab, period === p.id ? styles.tabActive : ""].filter(Boolean).join(" ")}
            aria-current={period === p.id ? "page" : undefined}
          >
            {p.label}
          </Link>
        ))}
      </nav>

      <ContentWithRail rail={<PointsGuide />}>
        {rows.length === 0 ? (
          <EmptyState
            icon={<Trophy />}
            title={period === "all" ? "Nobody has earned points yet" : `No points earned ${period === "week" ? "this week" : "this month"} yet`}
            hint="Be the first — publish a post (+10), leave a comment (+5) or finish a lesson (+20)."
            action={<Link href="/community" className={styles.emptyLink}>Go to the feed →</Link>}
          />
        ) : (
          <>
            {showTop && <TopThree rows={rows.slice(0, 3)} viewerId={viewer.id} />}
            {tableRows.length > 0 && <LeaderboardTable rows={tableRows} viewerId={viewer.id} />}
            {rows.length >= 50 && <p className={styles.note}>Showing the top 50.</p>}
          </>
        )}

        {meOutside && me && (
          <div className={styles.myRank} role="status">
            <span className={styles.myRankLabel}>Your rank</span>
            <span className={styles.myRankValue}>{me.rank}</span>
            <Avatar src={me.user.image ?? undefined} initials={initials(me.user.name)} size="sm" />
            <span className={styles.myRankName}>{me.user.name}</span>
            <span className={styles.myRankPoints}>{me.points.toLocaleString("en-US")}</span>
          </div>
        )}
        {!me && rows.length > 0 && (
          <p className={styles.note}>You haven&apos;t earned points {period === "all" ? "yet" : period === "week" ? "this week" : "this month"} — jump into the <Link href="/community">feed</Link> to get on the board.</p>
        )}
      </ContentWithRail>
    </div>
  );
}
