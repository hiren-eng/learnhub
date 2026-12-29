import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";
import { uniqueWebinarSlug, webinarBodySchema, type WebinarBody } from "@/lib/webinar-admin";
import { slugify } from "@/lib/utils";

export const runtime = "nodejs";

// Staff CRUD for the live schedule. Everything a workshop landing page renders
// is set here, so adding a session is a form fill rather than a deploy.

export async function GET() {
  const { error } = await requireStaff();
  if (error) return error;

  const rows = await db.webinar.findMany({
    orderBy: { startsAt: "desc" },
    include: { _count: { select: { registrations: true } } },
  });
  return NextResponse.json({ webinars: rows });
}

export async function POST(req: Request) {
  const { error } = await requireStaff();
  if (error) return error;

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

  const slug = await uniqueWebinarSlug(slugify(body.slug || body.title) || "workshop");

  const webinar = await db.webinar.create({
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

  return NextResponse.json({ webinar }, { status: 201 });
}
