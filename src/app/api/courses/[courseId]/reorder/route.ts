import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";
import { z } from "zod";

// Persists the full curriculum order after a drag-and-drop:
// chapter positions, lesson positions, and lessons moved across chapters.
const schema = z.object({
  chapters: z.array(
    z.object({
      id: z.string().min(1),
      lessonIds: z.array(z.string().min(1)),
    })
  ),
});

export async function POST(req: Request, { params }: { params: Promise<{ courseId: string }> }) {
  const { error } = await requireStaff();
  if (error) return error;

  try {
    const { courseId } = await params;
    const { chapters } = schema.parse(await req.json());

    // Only touch chapters that actually belong to this course.
    const owned = await db.chapter.findMany({ where: { courseId }, select: { id: true } });
    const ownedIds = new Set(owned.map((c) => c.id));

    const ops = [];
    for (let ci = 0; ci < chapters.length; ci++) {
      const ch = chapters[ci];
      if (!ownedIds.has(ch.id)) continue;
      ops.push(db.chapter.update({ where: { id: ch.id }, data: { position: ci + 1 } }));
      for (let li = 0; li < ch.lessonIds.length; li++) {
        ops.push(
          db.lesson.update({
            where: { id: ch.lessonIds[li] },
            data: { chapterId: ch.id, position: li + 1 },
          })
        );
      }
    }
    await db.$transaction(ops);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
