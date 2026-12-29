import styles from "./Progress.module.css";

interface ProgressProps { value: number; className?: string; }

export function Progress({ value, className = "" }: ProgressProps) {
  return (
    <div className={[styles.track, className].filter(Boolean).join(" ")}>
      <div className={styles.bar} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}
