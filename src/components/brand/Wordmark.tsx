import {
  MARK_DOT,
  MARK_VIEWBOX,
  MARK_WORD,
  WORDMARK_DOT,
  WORDMARK_VIEWBOX,
  WORDMARK_WORD,
} from "./wordmark-paths";
import styles from "./Wordmark.module.css";

/* The hirenspeaks. wordmark — the one brand mark, used by every nav, the footer
 * and the auth screens. Inline SVG so the ink can follow html[data-theme]
 * without a second request or a flash: near-black on paper, off-white on dark.
 * The trailing period is always rust. Size it by height; width follows.
 * `compact` renders the "h." mark for places the full word will not fit. */

interface Props {
  height?: number;
  compact?: boolean;
  className?: string;
}

export function Wordmark({ height = 22, compact = false, className = "" }: Props) {
  const viewBox = compact ? MARK_VIEWBOX : WORDMARK_VIEWBOX;
  const [, , vbWidth, vbHeight] = viewBox.split(" ").map(Number);
  return (
    <svg
      className={[styles.wordmark, className].filter(Boolean).join(" ")}
      viewBox={viewBox}
      width={Math.round((height * vbWidth) / vbHeight)}
      height={height}
      role="img"
      aria-label="hirenspeaks"
    >
      <path className={styles.ink} d={compact ? MARK_WORD : WORDMARK_WORD} />
      <path className={styles.dot} d={compact ? MARK_DOT : WORDMARK_DOT} />
    </svg>
  );
}
