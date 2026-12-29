import { NextResponse } from "next/server";
import { deleteLessonDiscussions } from "@/lib/discussions";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";
import { z } from "zod";

const patchSchema = z.object({
  title:       z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  type:        z.enum(["VIDEO", "AUDIO", "PDF", "IMAGE", "ARTICLE", "QUIZ", "ASSIGNMENT"]).optional(),
  videoUrl:    z.string().nullable().optional(),
  audioUrl:    z.string().nullable().optional(),
  fileUrl:     z.string().nullable().optional(),
  articleBody: z.string().nullable().optional(),
  duration:    z.number().int().min(0).nullable().optional(),
  isPublished: z.boolean().optional(),
  isFree:      z.boolean().optional(),
});

type Params = { params: Promise<{ lessonId: string }> };

export async function PATCH(req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;

  try {
    const { lessonId } = await params;
    const data = patchSchema.parse(await req.json());
    const lesson = await db.lesson.update({ where: { id: lessonId }, data });
    return NextResponse.json(lesson);
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;

  try {
    const { lessonId } = await params;
    await deleteLessonDiscussions([lessonId]);
    await db.lesson.delete({ where: { id: lessonId } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  }
}
