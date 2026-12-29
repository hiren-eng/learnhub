import { db } from "@/lib/db";

// Lesson discussions are Posts with `lessonId`. Their comments use a
// self-relation (replies → parent) that MongoDB can't cascade through, so any
// lesson/chapter/course delete must clear replies → comments → posts first.
export async function deleteLessonDiscussions(lessonIds: string[]) {
  if (lessonIds.length === 0) return;
  const posts = await db.post.findMany({ where: { lessonId: { in: lessonIds } }, select: { id: true } });
  const postIds = posts.map((p) => p.id);
  if (postIds.length === 0) return;
  await db.comment.deleteMany({ where: { postId: { in: postIds }, parentId: { not: null } } });
  await db.comment.deleteMany({ where: { postId: { in: postIds } } });
  await db.post.deleteMany({ where: { id: { in: postIds } } });
}

export async function deleteChapterDiscussions(chapterIds: string[]) {
  if (chapterIds.length === 0) return;
  const lessons = await db.lesson.findMany({ where: { chapterId: { in: chapterIds } }, select: { id: true } });
  await deleteLessonDiscussions(lessons.map((l) => l.id));
}

export async function deleteCourseDiscussions(courseId: string) {
  const chapters = await db.chapter.findMany({ where: { courseId }, select: { id: true } });
  await deleteChapterDiscussions(chapters.map((c) => c.id));
}
