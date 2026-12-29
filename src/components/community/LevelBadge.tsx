import styles from "./LevelBadge.module.css";

export function LevelBadge({ level, size = "sm", className = "" }: { level: number; size?: "sm" | "md"; className?: string }) {
  return (
    <span className={[styles.badge, styles[size], className].filter(Boolean).join(" ")} title={`Level ${level}`}>
      <span className={styles.l}>L</span>{level}
    </span>
  );
}
