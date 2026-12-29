import { Progress } from "@/components/ui/Progress";
import type { LevelInfo } from "@/lib/community-types";
import styles from "./LevelProgress.module.css";

export function LevelProgress({ xp, levelInfo, className = "" }: { xp: number; levelInfo: LevelInfo; className?: string }) {
  const { level, next, progressPct } = levelInfo;
  const label =
    next === null
      ? `${xp.toLocaleString("en-US")} XP · max level`
      : `${xp.toLocaleString("en-US")} / ${next.toLocaleString("en-US")} XP to level ${level + 1}`;
  return (
    <div className={[styles.wrap, className].filter(Boolean).join(" ")}>
      <div className={styles.row}>
        <span className={styles.level}>Level {level}</span>
        <span className={styles.meta}>{label}</span>
      </div>
      <Progress value={progressPct} />
    </div>
  );
}
