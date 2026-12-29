import type { ReactNode } from "react";
import styles from "./ContentWithRail.module.css";

/** Main column + sticky right rail (rail hidden under 1100px). */
export function ContentWithRail({ children, rail }: { children: ReactNode; rail?: ReactNode }) {
  return (
    <div className={rail ? styles.grid : styles.single}>
      <div className={styles.main}>{children}</div>
      {rail && <aside className={styles.rail}>{rail}</aside>}
    </div>
  );
}
