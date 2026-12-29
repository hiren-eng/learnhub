import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const schema = z.object({
  courseId: z.string().min(1),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "You must be signed in to enroll." }, { status: 401 });
  }

  try {
    const { courseId } = schema.parse(await req.json());

    const course = await db.course.findFirst({
      where: { id: courseId, isPublished: true },
      include: {
        chapters: {
          where: { isPublished: true },
          orderBy: { position: "asc" },
          include: {
            lessons: { where: { isPublished: true }, orderBy: { position: "asc" }, select: { id: true } },
          },
        },
      },
    });
    if (!course) return NextResponse.json({ error: "Course not found." }, { status: 404 });

    // Paid courses go through Razorpay: hand the client off to
    // POST /api/checkout rather than enrolling for free here.
    if (!course.isFree && course.price > 0) {
      return NextResponse.json(
        {
          requiresCheckout: true,
          courseId,
          error: "This course is paid — continue to checkout.",
        },
        { status: 402 }
      );
    }

    await db.enrollment.upsert({
      where: { userId_courseId: { userId: session.user.id, courseId } },
      update: {},
      create: { userId: session.user.id, courseId },
    });

    const firstLessonId = course.chapters.flatMap((ch) => ch.lessons)[0]?.id ?? null;
    return NextResponse.json({
      success: true,
      redirectTo: firstLessonId ? `/learn/${courseId}/${firstLessonId}` : "/my-learning",
    });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
