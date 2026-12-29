import { db } from "@/lib/db";

// Server-side data helpers for the student-facing frontend.
// All helpers fail soft (empty list / null) so a missing DB degrades the UI
// instead of crashing the page.

export interface InstructorLite {
  id: string;
  name: string;
  image: string | null;
  headline: string | null;
}

export interface CatalogCourse {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  thumbnail: string | null;
  price: number;
  isFree: boolean;
  level: string;
  category: string | null;
  /** Shared taxonomy slugs; the first is the course's primary track. */
  topicSlugs: string[];
  /** The visible byline — a personal-brand audience buys the person. */
  instructors: InstructorLite[];
  chapterCount: number;
  lessonCount: number;
  enrollmentCount: number;
}

const instructorSelect = { id: true, name: true, image: true, headline: true } as const;

/** Resolves a course's instructorIds into a byline. Fails soft to no byline. */
export async function getInstructors(ids: string[]): Promise<InstructorLite[]> {
  if (ids.length === 0) return [];
  try {
    const rows = await db.user.findMany({ where: { id: { in: ids } }, select: instructorSelect });
    const byId = new Map(rows.map((r) => [r.id, r]));
    // Preserve the order the course lists them in — the lead instructor first.
    return ids
      .map((id) => byId.get(id))
      .filter((r): r is NonNullable<typeof r> => !!r)
      .map((r) => ({ id: r.id, name: r.name ?? "Instructor", image: r.image, headline: r.headline }));
  } catch {
    return [];
  }
}

export interface PlayerLesson {
  id: string;
  title: string;
  type: string;
  duration: number | null;
  isFree: boolean;
  isCompleted: boolean;
}

export interface PlayerChapter {
  id: string;
  title: string;
  lessons: PlayerLesson[];
}

export async function getPublishedCourses(): Promise<CatalogCourse[]> {
  try {
    const courses = await db.course.findMany({
      where: { isPublished: true },
      include: {
        chapters: {
          where: { isPublished: true },
          include: { lessons: { where: { isPublished: true }, select: { id: true } } },
        },
        _count: { select: { enrollments: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    // One lookup for every byline on the page rather than one per card.
    const instructors = await getInstructors(
      Array.from(new Set(courses.flatMap((c) => c.instructorIds)))
    );
    const byId = new Map(instructors.map((i) => [i.id, i]));

    return courses.map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      description: c.description,
      thumbnail: c.thumbnail,
      price: c.price,
      isFree: c.isFree || c.price === 0,
      level: c.level,
      category: c.category,
      topicSlugs: c.topicSlugs,
      instructors: c.instructorIds.map((id) => byId.get(id)).filter((i): i is InstructorLite => !!i),
      chapterCount: c.chapters.length,
      lessonCount: c.chapters.reduce((n, ch) => n + ch.lessons.length, 0),
      enrollmentCount: c._count.enrollments,
    }));
  } catch {
    return [];
  }
}

export async function getCourseDetail(slug: string) {
  try {
    return await db.course.findFirst({
      where: { slug, isPublished: true },
      include: {
        chapters: {
          where: { isPublished: true },
          orderBy: { position: "asc" },
          include: {
            lessons: {
              where: { isPublished: true },
              orderBy: { position: "asc" },
              select: { id: true, title: true, type: true, duration: true, isFree: true },
            },
          },
        },
        _count: { select: { enrollments: true } },
      },
    });
  } catch {
    return null;
  }
}

export async function getEnrollment(userId: string, courseId: string) {
  try {
    return await db.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
  } catch {
    return null;
  }
}

export interface MyCourse {
  course: CatalogCourse;
  status: string;
  completedLessons: number;
  totalLessons: number;
  progressPct: number;
  resumeLessonId: string | null;
}

export async function getMyCourses(userId: string): Promise<MyCourse[]> {
  try {
    const enrollments = await db.enrollment.findMany({
      where: { userId },
      include: {
        course: {
          include: {
            chapters: {
              where: { isPublished: true },
              orderBy: { position: "asc" },
              include: {
                lessons: {
                  where: { isPublished: true },
                  orderBy: { position: "asc" },
                  select: { id: true },
                },
              },
            },
            _count: { select: { enrollments: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const lessonIds = enrollments.flatMap((e) =>
      e.course.chapters.flatMap((ch) => ch.lessons.map((l) => l.id))
    );
    const progress = await db.lessonProgress.findMany({
      where: { userId, lessonId: { in: lessonIds }, isCompleted: true },
      select: { lessonId: true },
    });
    const completed = new Set(progress.map((p) => p.lessonId));

    const instructors = await getInstructors(
      Array.from(new Set(enrollments.flatMap((e) => e.course.instructorIds)))
    );
    const byId = new Map(instructors.map((i) => [i.id, i]));

    return enrollments.map((e) => {
      const orderedLessons = e.course.chapters.flatMap((ch) => ch.lessons.map((l) => l.id));
      const done = orderedLessons.filter((id) => completed.has(id)).length;
      const resume = orderedLessons.find((id) => !completed.has(id)) ?? orderedLessons[0] ?? null;
      return {
        course: {
          id: e.course.id,
          slug: e.course.slug,
          title: e.course.title,
          description: e.course.description,
          thumbnail: e.course.thumbnail,
          price: e.course.price,
          isFree: e.course.isFree || e.course.price === 0,
          level: e.course.level,
          category: e.course.category,
          topicSlugs: e.course.topicSlugs,
          instructors: e.course.instructorIds.map((id) => byId.get(id)).filter((i): i is InstructorLite => !!i),
          chapterCount: e.course.chapters.length,
          lessonCount: orderedLessons.length,
          enrollmentCount: e.course._count.enrollments,
        },
        status: e.status,
        completedLessons: done,
        totalLessons: orderedLessons.length,
        progressPct: orderedLessons.length ? Math.round((done / orderedLessons.length) * 100) : 0,
        resumeLessonId: resume,
      };
    });
  } catch {
    return [];
  }
}

export interface PlayerData {
  course: { id: string; slug: string; title: string };
  chapters: PlayerChapter[];
  lesson: {
    id: string;
    title: string;
    description: string | null;
    type: string;
    videoUrl: string | null;
    audioUrl: string | null;
    fileUrl: string | null;
    articleBody: string | null;
    duration: number | null;
    isCompleted: boolean;
    quiz: { questions: { id: string; text: string; options: string[]; correctAnswer: number; explanation: string | null }[] } | null;
    resources: { id: string; name: string; url: string; type: string }[];
  };
  prevLessonId: string | null;
  nextLessonId: string | null;
  completedLessons: number;
  totalLessons: number;
  progressPct: number;
}

export async function getPlayerData(
  userId: string,
  courseId: string,
  lessonId: string
): Promise<PlayerData | "not-enrolled" | null> {
  try {
    const course = await db.course.findFirst({
      where: { id: courseId, isPublished: true },
      include: {
        chapters: {
          where: { isPublished: true },
          orderBy: { position: "asc" },
          include: {
            lessons: {
              where: { isPublished: true },
              orderBy: { position: "asc" },
              include: {
                quiz: { include: { questions: { orderBy: { position: "asc" } } } },
                resources: true,
              },
            },
          },
        },
      },
    });
    if (!course) return null;

    const enrollment = await db.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });

    const orderedLessons = course.chapters.flatMap((ch) => ch.lessons);
    const lesson = orderedLessons.find((l) => l.id === lessonId);
    if (!lesson) return null;

    if (!enrollment && !lesson.isFree) return "not-enrolled";

    const progress = await db.lessonProgress.findMany({
      where: { userId, lessonId: { in: orderedLessons.map((l) => l.id) }, isCompleted: true },
      select: { lessonId: true },
    });
    const completed = new Set(progress.map((p) => p.lessonId));

    const idx = orderedLessons.findIndex((l) => l.id === lessonId);
    const done = orderedLessons.filter((l) => completed.has(l.id)).length;

    return {
      course: { id: course.id, slug: course.slug, title: course.title },
      chapters: course.chapters.map((ch) => ({
        id: ch.id,
        title: ch.title,
        lessons: ch.lessons.map((l) => ({
          id: l.id,
          title: l.title,
          type: l.type,
          duration: l.duration,
          isFree: l.isFree,
          isCompleted: completed.has(l.id),
        })),
      })),
      lesson: {
        id: lesson.id,
        title: lesson.title,
        description: lesson.description,
        type: lesson.type,
        videoUrl: lesson.videoUrl,
        audioUrl: lesson.audioUrl,
        fileUrl: lesson.fileUrl,
        articleBody: lesson.articleBody,
        duration: lesson.duration,
        isCompleted: completed.has(lesson.id),
        quiz: lesson.quiz
          ? {
              questions: lesson.quiz.questions.map((q) => ({
                id: q.id,
                text: q.text,
                options: q.options,
                correctAnswer: q.correctAnswer,
                explanation: q.explanation,
              })),
            }
          : null,
        resources: lesson.resources,
      },
      prevLessonId: idx > 0 ? orderedLessons[idx - 1].id : null,
      nextLessonId: idx < orderedLessons.length - 1 ? orderedLessons[idx + 1].id : null,
      completedLessons: done,
      totalLessons: orderedLessons.length,
      progressPct: orderedLessons.length ? Math.round((done / orderedLessons.length) * 100) : 0,
    };
  } catch {
    return null;
  }
}
