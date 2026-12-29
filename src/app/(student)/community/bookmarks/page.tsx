import { redirect } from "next/navigation";
import { FeedList } from "@/components/community/FeedList";
import { getViewer } from "@/lib/community-access";
import { getFeed } from "@/lib/community";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Bookmarks — Community" };

export default async function BookmarksPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?callbackUrl=/community/bookmarks");
  const feed = await getFeed({ viewer, filter: "bookmarked" });

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Saved</p>
        <h1 className={styles.title}>Bookmarks</h1>
        <p className={styles.subtitle}>Posts you kept to come back to.</p>
      </header>
      <FeedList
        initial={feed}
        params={{ filter: "bookmarked" }}
        emptyTitle="Nothing saved yet"
        emptyHint="Tap Save on any post and it will be waiting for you here."
      />
    </div>
  );
}
