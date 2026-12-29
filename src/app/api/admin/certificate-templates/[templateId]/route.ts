import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";
import { setDefaultTemplate } from "@/lib/certificates";

type Params = { params: Promise<{ templateId: string }> };

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  htmlBody: z.string().trim().min(1).max(20000).optional(),
  logoUrl: z.string().trim().max(500).nullable().optional(),
  signatureUrl: z.string().trim().max(500).nullable().optional(),
  isDefault: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;
  const { templateId } = await params;

  const existing = await db.certificateTemplate.findUnique({ where: { id: templateId } });
  if (!existing) return NextResponse.json({ error: "Template not found." }, { status: 404 });

  try {
    const body = schema.parse(await req.json());
    if (body.isDefault === true) await setDefaultTemplate(templateId);

    const updated = await db.certificateTemplate.update({
      where: { id: templateId },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.htmlBody !== undefined ? { htmlBody: body.htmlBody } : {}),
        ...(body.logoUrl !== undefined ? { logoUrl: body.logoUrl } : {}),
        ...(body.signatureUrl !== undefined ? { signatureUrl: body.signatureUrl } : {}),
      },
    });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;
  const { templateId } = await params;

  const template = await db.certificateTemplate.findUnique({
    where: { id: templateId },
    include: { _count: { select: { certificates: true } } },
  });
  if (!template) return NextResponse.json({ error: "Template not found." }, { status: 404 });

  // Certificates keep a required reference to their template, so removing one
  // that has been used would orphan issued records.
  if (template._count.certificates > 0) {
    return NextResponse.json(
      { error: `This template has issued ${template._count.certificates} certificate(s) and can't be deleted.` },
      { status: 409 }
    );
  }

  await db.certificateTemplate.delete({ where: { id: templateId } });

  // Never leave the school without a default.
  if (template.isDefault) {
    const next = await db.certificateTemplate.findFirst({ orderBy: { createdAt: "asc" } });
    if (next) await setDefaultTemplate(next.id);
  }
  return NextResponse.json({ success: true });
}
