import { LEVEL_THRESHOLDS, POINTS } from "@/lib/gamification";
import styles from "./PointsGuide.module.css";

const ROWS = [
  { label: "Publish a post", points: POINTS.POST },
  { label: "Comment or reply", points: POINTS.COMMENT },
  { label: "Receive a reaction", points: POINTS.REACTION_RECEIVED },
  { label: "Vote in a poll", points: POINTS.POLL_VOTE },
  { label: "Complete a lesson", points: POINTS.LESSON_COMPLETED },
  { label: "Complete a course", points: POINTS.COURSE_COMPLETED },
];

export function PointsGuide() {
  return (
    <section className={styles.guide} aria-labelledby="points-guide-title">
      <h2 id="points-guide-title" className={styles.heading}>How points work</h2>
      <dl className={styles.rows}>
        {ROWS.map(({ label, points }) => (
          <div key={label} className={styles.row}>
            <dt className={styles.rowLabel}>{label}</dt>
            <dd className={styles.rowPoints}>+{points}</dd>
          </div>
        ))}
      </dl>

      <h3 className={styles.heading}>Levels</h3>
      <dl className={styles.rows}>
        {LEVEL_THRESHOLDS.map((xp, i) => (
          <div key={xp} className={styles.row}>
            <dt className={styles.rowLabel}>Level {i + 1}</dt>
            <dd className={styles.rowPoints}>{xp.toLocaleString("en-US")}</dd>
          </div>
        ))}
      </dl>

      <p className={styles.note}>
        Points count all-time and per week and month. Un-reacting or un-completing a lesson takes them back.
      </p>
    </section>
  );
}
