import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";
import { contentSchema, getLandingPage, serializeLandingPage } from "@/lib/landing-pages";

type Params = { params: Promise<{ pageId: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;
  const { pageId } = await params;
  const page = await getLandingPage(pageId);
  if (!page) return NextResponse.json({ error: "Page not found." }, { status: 404 });
  return NextResponse.json(page);
}

const patchSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  slug: z.string().trim().min(1).max(160).regex(/^[a-z0-9-]+$/).optional(),
  isPublished: z.boolean().optional(),
  seoTitle: z.string().trim().max(160).nullable().optional(),
  seoDesc: z.string().trim().max(300).nullable().optional(),
  content: contentSchema.optional(),
});

export async function PATCH(req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;
  const { pageId } = await params;

  let body: z.infer<typeof patchSchema>;
  try {
    body = patchSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (body.slug) {
    const clash = await db.landingPage.findFirst({
      where: { slug: body.slug, NOT: { id: pageId } },
      select: { id: true },
    });
    if (clash) return NextResponse.json({ error: "That URL slug is already in use." }, { status: 409 });
  }

  try {
    const page = await db.landingPage.update({
      where: { id: pageId },
      data: {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.slug !== undefined ? { slug: body.slug } : {}),
        ...(body.isPublished !== undefined ? { isPublished: body.isPublished } : {}),
        ...(body.seoTitle !== undefined ? { seoTitle: body.seoTitle } : {}),
        ...(body.seoDesc !== undefined ? { seoDesc: body.seoDesc } : {}),
        ...(body.content !== undefined ? { content: body.content } : {}),
      },
    });
    return NextResponse.json(serializeLandingPage(page));
  } catch {
    return NextResponse.json({ error: "Page not found." }, { status: 404 });
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;
  const { pageId } = await params;
  try {
    await db.landingPage.delete({ where: { id: pageId } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Page not found." }, { status: 404 });
  }
}
