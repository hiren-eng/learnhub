import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";
import { awardPoints, POINTS } from "@/lib/gamification";
import { issueCertificateIfEarned } from "@/lib/certificates";

const schema = z.object({
  lessonId:    z.string().min(1),
  isCompleted: z.boolean().default(true),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  try {
    const { lessonId, isCompleted } = schema.parse(await req.json());
    const userId = session.user.id;

    const lesson = await db.lesson.findUnique({
      where: { id: lessonId },
      include: { chapter: { select: { courseId: true } } },
    });
    if (!lesson) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });

    const previous = await db.lessonProgress.findUnique({ where: { userId_lessonId: { userId, lessonId } } });
    await db.lessonProgress.upsert({
      where: { userId_lessonId: { userId, lessonId } },
      update: { isCompleted, completedAt: isCompleted ? new Date() : null },
      create: { userId, lessonId, isCompleted, completedAt: isCompleted ? new Date() : null },
    });

    // If every published lesson in the course is now complete, mark the enrollment.
    const courseId = lesson.chapter.courseId;
    const chapters = await db.chapter.findMany({
      where: { courseId, isPublished: true },
      include: { lessons: { where: { isPublished: true }, select: { id: true } } },
    });
    const allLessonIds = chapters.flatMap((ch) => ch.lessons.map((l) => l.id));
    const doneCount = await db.lessonProgress.count({
      where: { userId, lessonId: { in: allLessonIds }, isCompleted: true },
    });
    const courseCompleted = allLessonIds.length > 0 && doneCount === allLessonIds.length;

    const enrollment = await db.enrollment.findUnique({ where: { userId_courseId: { userId, courseId } } });
    await db.enrollment.updateMany({
      where: { userId, courseId },
      data: courseCompleted
        ? { status: "COMPLETED", completedAt: new Date() }
        : { status: "ACTIVE", completedAt: null },
    });

    // Gamification (FRONTEND.md §7): +20 per lesson, +100 per course, reversed on un-complete.
    if (isCompleted && !previous?.isCompleted) await awardPoints(userId, POINTS.LESSON_COMPLETED, "LESSON_COMPLETED", lessonId);
    if (!isCompleted && previous?.isCompleted) await awardPoints(userId, -POINTS.LESSON_COMPLETED, "LESSON_UNCOMPLETED", lessonId);
    if (courseCompleted && enrollment && enrollment.status !== "COMPLETED") await awardPoints(userId, POINTS.COURSE_COMPLETED, "COURSE_COMPLETED", courseId);

    // Certificate on completion. Idempotent, so re-completing (or re-ticking the
    // last lesson) returns the same certificate rather than issuing another.
    const certificateId = courseCompleted ? await issueCertificateIfEarned(userId, courseId) : null;

    return NextResponse.json({
      success: true,
      courseCompleted,
      completedLessons: doneCount,
      totalLessons: allLessonIds.length,
      ...(certificateId ? { certificateId } : {}),
    });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
