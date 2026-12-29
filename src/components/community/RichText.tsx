import Link from "next/link";
import type { ReactNode } from "react";
import { HASHTAG_RE, MENTION_RE, URL_RE } from "@/lib/text";
import styles from "./RichText.module.css";

// Groups: 1,2 = mention name/id · 3 = url · 4,5 = hashtag prefix/tag
const TOKEN_SOURCE = `${MENTION_RE.source}|${URL_RE.source}|${HASHTAG_RE.source}`;

interface Props {
  content: string;
  clamp?: boolean;
  className?: string;
}

function displayUrl(url: string) {
  const stripped = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return stripped.length > 60 ? stripped.slice(0, 57) + "…" : stripped;
}

/** Server-safe renderer: mentions → profile links, #tags → tag feeds, URLs → anchors. */
export function RichText({ content, clamp = false, className = "" }: Props) {
  const nodes: ReactNode[] = [];
  const re = new RegExp(TOKEN_SOURCE, "gu");
  let last = 0;
  let key = 0;

  for (const m of content.matchAll(re)) {
    const idx = m.index ?? 0;
    if (idx > last) nodes.push(content.slice(last, idx));
    if (m[1] && m[2]) {
      nodes.push(
        <Link key={key++} href={`/community/members/${m[2]}`} className={styles.mention}>
          @{m[1]}
        </Link>
      );
    } else if (m[3]) {
      nodes.push(
        <a key={key++} href={m[3]} target="_blank" rel="noopener noreferrer" className={styles.link}>
          {displayUrl(m[3])}
        </a>
      );
    } else if (m[5] !== undefined) {
      if (m[4]) nodes.push(m[4]);
      nodes.push(
        <Link key={key++} href={`/community?tag=${encodeURIComponent(m[5].toLowerCase())}`} className={styles.tag}>
          #{m[5]}
        </Link>
      );
    }
    last = idx + m[0].length;
  }
  if (last < content.length) nodes.push(content.slice(last));

  return <div className={[styles.text, clamp ? styles.clamp : "", className].filter(Boolean).join(" ")}>{nodes}</div>;
}
