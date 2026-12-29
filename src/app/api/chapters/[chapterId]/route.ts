import { NextResponse } from "next/server";
import { deleteChapterDiscussions } from "@/lib/discussions";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";
import { z } from "zod";

const patchSchema = z.object({
  title:       z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  isPublished: z.boolean().optional(),
  isFree:      z.boolean().optional(),
});

type Params = { params: Promise<{ chapterId: string }> };

export async function PATCH(req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;

  try {
    const { chapterId } = await params;
    const data = patchSchema.parse(await req.json());
    const chapter = await db.chapter.update({ where: { id: chapterId }, data });
    return NextResponse.json(chapter);
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;

  try {
    const { chapterId } = await params;
    await deleteChapterDiscussions([chapterId]);
    await db.chapter.delete({ where: { id: chapterId } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Chapter not found." }, { status: 404 });
  }
}
