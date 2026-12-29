import { db } from "@/lib/db";
import { getViewer } from "@/lib/community-access";
import { getFeed, getSpaces } from "@/lib/community";
import { FeedList } from "./FeedList";
import { PostComposer } from "./PostComposer";
import styles from "./LessonDiscussion.module.css";

/** Lesson-scoped discussion (FRONTEND.md §4.12). Rendered inside the course player. */
export async function LessonDiscussion({ lessonId }: { lessonId: string }) {
  const viewer = await getViewer();
  if (!viewer) return null;

  const [feed, spaces, total] = await Promise.all([
    getFeed({ viewer, lessonId, take: 20 }),
    getSpaces(viewer),
    db.post.count({ where: { lessonId } }).catch(() => 0),
  ]);

  return (
    <section className={styles.section} id="discussion" aria-labelledby="discussion-heading">
      <div className={styles.head}>
        <h2 id="discussion-heading" className={styles.title}>
          Discussion
          {total > 0 && <span className={styles.count}>{total}</span>}
        </h2>
        <p className={styles.hint}>Mention classmates with @.</p>
      </div>
      <PostComposer spaces={spaces} lessonId={lessonId} viewer={{ name: viewer.name, image: viewer.image }} compact />
      <FeedList
        initial={feed}
        params={{ lessonId }}
        emptyTitle="No discussion yet"
        emptyHint="Stuck on something or had an aha moment? Post it here — your classmates and instructor can reply."
      />
    </section>
  );
}
