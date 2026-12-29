import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";
import { DEFAULT_TEMPLATE_HTML, getTemplates, setDefaultTemplate } from "@/lib/certificates";

export async function GET() {
  const { error } = await requireStaff();
  if (error) return error;
  return NextResponse.json(await getTemplates());
}

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  htmlBody: z.string().trim().min(1).max(20000).optional(),
  logoUrl: z.string().trim().max(500).optional().nullable(),
  signatureUrl: z.string().trim().max(500).optional().nullable(),
  isDefault: z.boolean().optional(),
});

export async function POST(req: Request) {
  const { error } = await requireStaff();
  if (error) return error;
  try {
    const body = schema.parse(await req.json());
    const count = await db.certificateTemplate.count();
    const created = await db.certificateTemplate.create({
      data: {
        name: body.name,
        htmlBody: body.htmlBody?.trim() || DEFAULT_TEMPLATE_HTML,
        logoUrl: body.logoUrl || null,
        signatureUrl: body.signatureUrl || null,
        // The very first template has to be the default, or issuance has nothing to pick.
        isDefault: body.isDefault ?? count === 0,
      },
    });
    if (created.isDefault) await setDefaultTemplate(created.id);
    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
