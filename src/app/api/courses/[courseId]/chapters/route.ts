import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";
import { z } from "zod";

const schema = z.object({
  title: z.string().min(1),
});

export async function POST(req: Request, { params }: { params: Promise<{ courseId: string }> }) {
  const { error } = await requireStaff();
  if (error) return error;

  try {
    const { courseId } = await params;
    const { title } = schema.parse(await req.json());

    const course = await db.course.findUnique({ where: { id: courseId }, select: { id: true } });
    if (!course) return NextResponse.json({ error: "Course not found." }, { status: 404 });

    const last = await db.chapter.findFirst({
      where: { courseId },
      orderBy: { position: "desc" },
      select: { position: true },
    });

    const chapter = await db.chapter.create({
      data: { courseId, title, position: (last?.position ?? 0) + 1 },
      include: { lessons: true },
    });
    return NextResponse.json(chapter, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
