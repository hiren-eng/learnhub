import { NextResponse } from "next/server";
import { deleteCourseDiscussions } from "@/lib/discussions";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";
import { z } from "zod";

const patchSchema = z.object({
  title:       z.string().min(3).optional(),
  description: z.string().nullable().optional(),
  category:    z.string().nullable().optional(),
  level:       z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
  price:       z.number().min(0).optional(),
  isFree:      z.boolean().optional(),
  isPublished: z.boolean().optional(),
  thumbnail:   z.string().nullable().optional(),
  topicSlugs:    z.array(z.string()).max(6).optional(),
  instructorIds: z.array(z.string()).max(6).optional(),
});

type Params = { params: Promise<{ courseId: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;

  const { courseId } = await params;
  const course = await db.course.findUnique({
    where: { id: courseId },
    include: {
      chapters: {
        orderBy: { position: "asc" },
        include: { lessons: { orderBy: { position: "asc" } } },
      },
    },
  });
  if (!course) return NextResponse.json({ error: "Course not found." }, { status: 404 });
  return NextResponse.json(course);
}

export async function PATCH(req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;

  try {
    const { courseId } = await params;
    const data = patchSchema.parse(await req.json());
    const course = await db.course.update({ where: { id: courseId }, data });

    // Keep the tag → course deep link pointing at whichever track is primary
    // now, and release the one it used to claim.
    if (data.topicSlugs) {
      const primary = data.topicSlugs[0];
      await db.topic.updateMany({
        where: { courseId: course.id, ...(primary ? { slug: { not: primary } } : {}) },
        data: { courseId: null },
      });
      if (primary) {
        await db.topic
          .update({ where: { slug: primary }, data: { courseId: course.id } })
          .catch(() => null);
      }
    }

    return NextResponse.json(course);
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;

  try {
    const { courseId } = await params;
    await deleteCourseDiscussions(courseId);
    await db.course.delete({ where: { id: courseId } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Course not found." }, { status: 404 });
  }
}
