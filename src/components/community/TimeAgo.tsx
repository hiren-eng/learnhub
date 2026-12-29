import { timeAgo } from "@/lib/text";
import styles from "./TimeAgo.module.css";

/** Timestamps are data — mono, muted, tabular (DESIGN.md §2). */
export function TimeAgo({ date, className }: { date: string; className?: string }) {
  const d = new Date(date);
  return (
    <time
      dateTime={date}
      title={d.toLocaleString()}
      className={[styles.time, className].filter(Boolean).join(" ")}
      suppressHydrationWarning
    >
      {timeAgo(d)}
    </time>
  );
}
