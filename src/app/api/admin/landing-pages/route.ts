import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";
import { slugify } from "@/lib/utils";
import { contentSchema, getLandingPages, serializeLandingPage, uniqueSlug } from "@/lib/landing-pages";

export async function GET() {
  const { error } = await requireStaff();
  if (error) return error;
  return NextResponse.json(await getLandingPages());
}

const createSchema = z.object({
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().max(160).regex(/^[a-z0-9-]+$/).optional().nullable(),
  isPublished: z.boolean().optional(),
  seoTitle: z.string().trim().max(160).optional().nullable(),
  seoDesc: z.string().trim().max(300).optional().nullable(),
  content: contentSchema.optional(),
});

export async function POST(req: Request) {
  const { error } = await requireStaff();
  if (error) return error;

  let body: z.infer<typeof createSchema>;
  try {
    body = createSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // An explicit slug is honoured or rejected; a derived one is de-duplicated.
  let slug: string;
  if (body.slug) {
    const clash = await db.landingPage.findUnique({ where: { slug: body.slug }, select: { id: true } });
    if (clash) return NextResponse.json({ error: "That URL slug is already in use." }, { status: 409 });
    slug = body.slug;
  } else {
    slug = await uniqueSlug(slugify(body.title));
  }

  const page = await db.landingPage.create({
    data: {
      title: body.title,
      slug,
      isPublished: body.isPublished ?? false,
      seoTitle: body.seoTitle ?? null,
      seoDesc: body.seoDesc ?? null,
      content: body.content ?? { blocks: [] },
    },
  });
  return NextResponse.json(serializeLandingPage(page), { status: 201 });
}
