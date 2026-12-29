import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";
import { uniqueWebinarSlug, webinarBodySchema, type WebinarBody } from "@/lib/webinar-admin";
import { slugify } from "@/lib/utils";

export const runtime = "nodejs";

export async function PATCH(req: Request, { params }: { params: Promise<{ webinarId: string }> }) {
  const { error } = await requireStaff();
  if (error) return error;

  const { webinarId } = await params;
  const existing = await db.webinar.findUnique({ where: { id: webinarId } });
  if (!existing) return NextResponse.json({ error: "Session not found." }, { status: 404 });

  let body: WebinarBody;
  try {
    body = webinarBodySchema.parse(await req.json());
  } catch (err) {
    const first = err instanceof z.ZodError ? err.issues[0]?.message : null;
    return NextResponse.json({ error: first ?? "Check the form and try again." }, { status: 400 });
  }

  const startsAt = new Date(body.startsAt);
  if (Number.isNaN(startsAt.getTime())) {
    return NextResponse.json({ error: "That date and time isn't valid." }, { status: 400 });
  }

  // Keep the published URL stable: only re-slug when the field was actually
  // edited, because ads and shares already point at the old one.
  const requested = slugify(body.slug || body.title) || existing.slug;
  const slug =
    requested === existing.slug ? existing.slug : await uniqueWebinarSlug(requested, existing.id);

  const webinar = await db.webinar.update({
    where: { id: existing.id },
    data: {
      title: body.title,
      slug,
      summary: body.summary || null,
      promise: body.promise || null,
      startsAt,
      durationMins: body.durationMins,
      hostIds: body.hostIds,
      isFree: body.isFree || body.price <= 0,
      price: body.price,
      capacity: body.capacity,
      replayUrl: body.replayUrl || null,
      isPublished: body.isPublished,
      topicSlugs: body.topicSlugs,
      ogImage: body.ogImage || null,
    },
  });

  return NextResponse.json({ webinar });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ webinarId: string }> }) {
  const { error } = await requireStaff();
  if (error) return error;

  const { webinarId } = await params;
  const existing = await db.webinar.findUnique({
    where: { id: webinarId },
    include: { _count: { select: { registrations: true } } },
  });
  if (!existing) return NextResponse.json({ error: "Session not found." }, { status: 404 });

  // Registrations are leads. Deleting a session that has them would throw the
  // leads away silently — unpublishing is almost always what was meant.
  if (existing._count.registrations > 0) {
    return NextResponse.json(
      {
        error: `This session has ${existing._count.registrations} registrations. Export them first, then unpublish it instead of deleting.`,
      },
      { status: 409 }
    );
  }

  await db.webinar.delete({ where: { id: existing.id } });
  return NextResponse.json({ success: true });
}
