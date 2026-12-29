import type { ReactNode } from "react";
import styles from "./EmptyState.module.css";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  hint?: string;
  action?: ReactNode;
  compact?: boolean;
  /** Centre the block — for full-page empties only (DESIGN.md §6). */
  center?: boolean;
}

export function EmptyState({ icon, title, hint, action, compact = false, center = false }: EmptyStateProps) {
  return (
    <div className={[styles.empty, compact ? styles.compact : "", center ? styles.center : ""].filter(Boolean).join(" ")}>
      {icon && <span className={styles.icon}>{icon}</span>}
      <p className={styles.title}>{title}</p>
      {hint && <p className={styles.hint}>{hint}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
