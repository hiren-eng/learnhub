import Link from "next/link";
import { Bookmark, Clock, Flame, Hash, Pin, User, X } from "lucide-react";
import type { FeedFilter } from "@/lib/community-types";
import styles from "./FeedFilters.module.css";

const FILTERS: { id: FeedFilter; label: string; icon: typeof Clock }[] = [
  { id: "latest", label: "Latest", icon: Clock },
  { id: "top", label: "Top", icon: Flame },
  { id: "pinned", label: "Pinned", icon: Pin },
  { id: "mine", label: "My posts", icon: User },
  { id: "bookmarked", label: "Bookmarked", icon: Bookmark },
];

interface Props {
  active: FeedFilter;
  tag?: string | null;
  basePath?: string;
  /** Hide filters that don't make sense in this context (e.g. bookmarked inside a space). */
  hide?: FeedFilter[];
}

function href(basePath: string, filter: FeedFilter, tag?: string | null) {
  const qs = new URLSearchParams();
  if (filter !== "latest") qs.set("filter", filter);
  if (tag) qs.set("tag", tag);
  const s = qs.toString();
  return s ? `${basePath}?${s}` : basePath;
}

export function FeedFilters({ active, tag, basePath = "/community", hide = [] }: Props) {
  return (
    <div className={styles.bar} role="navigation" aria-label="Feed filters">
      <div className={styles.chips}>
        {FILTERS.filter((f) => !hide.includes(f.id)).map(({ id, label, icon: Icon }) => (
          <Link key={id} href={href(basePath, id, tag)} className={[styles.chip, active === id ? styles.chipActive : ""].join(" ")} aria-current={active === id ? "page" : undefined}>
            <Icon />{label}
          </Link>
        ))}
      </div>
      {tag && (
        <Link href={href(basePath, active, null)} className={styles.tagChip} title="Clear tag filter">
          <Hash />{tag}<X className={styles.tagClose} />
        </Link>
      )}
    </div>
  );
}
