import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getTopics } from "@/lib/topics";
import { BuilderClient, type BuilderCourse } from "./BuilderClient";

export const dynamic = "force-dynamic";

export default async function CourseBuilderPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;

  let course = null;
  try {
    course = await db.course.findUnique({
      where: { id: courseId },
      include: {
        chapters: {
          orderBy: { position: "asc" },
          include: { lessons: { orderBy: { position: "asc" } } },
        },
      },
    });
  } catch {
    course = null;
  }
  if (!course) notFound();

  // Options for the track/byline editor in the details panel.
  const [topics, staff] = await Promise.all([
    getTopics(),
    db.user
      .findMany({
        where: { role: { in: ["ADMIN", "INSTRUCTOR"] } },
        select: { id: true, name: true, email: true },
        orderBy: { name: "asc" },
      })
      .catch(() => []),
  ]);

  const data: BuilderCourse = {
    id: course.id,
    title: course.title,
    slug: course.slug,
    price: course.price,
    isFree: course.isFree,
    level: course.level,
    category: course.category,
    topicSlugs: course.topicSlugs,
    instructorIds: course.instructorIds,
    isPublished: course.isPublished,
    createdAt: course.createdAt.toISOString(),
    chapters: course.chapters.map((ch) => ({
      id: ch.id,
      title: ch.title,
      isPublished: ch.isPublished,
      lessons: ch.lessons.map((l) => ({
        id: l.id,
        title: l.title,
        type: l.type,
        duration: l.duration ?? 0,
        isPublished: l.isPublished,
        isFree: l.isFree,
        videoUrl: l.videoUrl ?? undefined,
        description: l.description ?? undefined,
      })),
    })),
  };

  return (
    <BuilderClient
      course={data}
      topics={topics.map((t) => ({ slug: t.slug, label: t.label }))}
      staff={staff.map((u) => ({ id: u.id, name: u.name ?? u.email }))}
    />
  );
}
