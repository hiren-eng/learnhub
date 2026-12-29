import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";
import { z } from "zod";

const schema = z.object({
  title: z.string().min(1),
  type:  z.enum(["VIDEO", "AUDIO", "PDF", "IMAGE", "ARTICLE", "QUIZ", "ASSIGNMENT"]).default("VIDEO"),
});

export async function POST(req: Request, { params }: { params: Promise<{ chapterId: string }> }) {
  const { error } = await requireStaff();
  if (error) return error;

  try {
    const { chapterId } = await params;
    const { title, type } = schema.parse(await req.json());

    const chapter = await db.chapter.findUnique({ where: { id: chapterId }, select: { id: true } });
    if (!chapter) return NextResponse.json({ error: "Chapter not found." }, { status: 404 });

    const last = await db.lesson.findFirst({
      where: { chapterId },
      orderBy: { position: "desc" },
      select: { position: true },
    });

    const lesson = await db.lesson.create({
      data: { chapterId, title, type, position: (last?.position ?? 0) + 1 },
    });
    return NextResponse.json(lesson, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
