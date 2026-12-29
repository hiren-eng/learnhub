import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import type { LeaderboardRow } from "@/lib/community-types";
import { initials } from "@/lib/utils";
import { LevelBadge } from "./LevelBadge";
import { RoleBadge } from "./RoleBadge";
import styles from "./LeaderboardTable.module.css";

export function LeaderboardTable({ rows, viewerId }: { rows: LeaderboardRow[]; viewerId: string }) {
  if (rows.length === 0) return null;
  return (
    <div className={styles.wrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th className={styles.thRank}>Rank</th>
            <th>Member</th>
            <th className={styles.thPoints}>Points</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const me = r.user.id === viewerId;
            return (
              <tr key={r.user.id} className={[styles.row, me ? styles.me : ""].filter(Boolean).join(" ")}>
                <td className={styles.tdRank}>{r.rank}</td>
                <td className={styles.tdMember}>
                  <Link href={`/community/members/${r.user.id}`} className={styles.member}>
                    <Avatar src={r.user.image ?? undefined} initials={initials(r.user.name)} size="sm" />
                    <span className={styles.name}>
                      {r.user.name}
                      {me && <span className={styles.you}>you</span>}
                    </span>
                    <RoleBadge role={r.user.role} />
                    <LevelBadge level={r.user.level} />
                  </Link>
                </td>
                <td className={styles.tdPoints}>{r.points.toLocaleString("en-US")}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
