import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";
import { z } from "zod";

const schema = z.object({
  title:       z.string().min(3),
  slug:        z.string(),
  description: z.string().optional(),
  level:       z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("BEGINNER"),
  price:       z.number().default(0),
  category:    z.string().optional(),
  // Shared taxonomy — the first slug is the primary track (see model Topic).
  topicSlugs:    z.array(z.string()).max(6).default([]),
  // The visible byline on the course card and detail page.
  instructorIds: z.array(z.string()).max(6).default([]),
});

export async function GET() {
  const { error } = await requireStaff();
  if (error) return error;

  const courses = await db.course.findMany({
    include: { _count: { select: { enrollments: true, chapters: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(courses);
}

export async function POST(req: Request) {
  const { error } = await requireStaff();
  if (error) return error;

  try {
    const data = schema.parse(await req.json());
    const existing = await db.course.findUnique({ where: { slug: data.slug } });
    const slug = existing ? `${data.slug}-${Date.now()}` : data.slug;
    const course = await db.course.create({ data: { ...data, slug } });

    // Wire the tag → course deep link for the primary track, so a #geo chip
    // anywhere on the platform lands on this course.
    const primary = data.topicSlugs[0];
    if (primary) {
      await db.topic
        .update({ where: { slug: primary }, data: { courseId: course.id } })
        .catch(() => null);
    }

    return NextResponse.json(course, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
