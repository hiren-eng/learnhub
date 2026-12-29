import styles from "./sections.module.css";

/* The HirenSpeaks signature: a headline ends in a rust full stop. A title that
 * already ends in "?" or "!" keeps its own punctuation. */
export function BrandStop({ text }: { text: string }) {
  const trimmed = text.trim().replace(/\.$/, "");
  if (/[?!…]$/.test(trimmed)) return <>{trimmed}</>;
  return <>{trimmed}<span className={styles.stop}>.</span></>;
}
