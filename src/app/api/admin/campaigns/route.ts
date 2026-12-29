import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";
import { getCampaigns } from "@/lib/campaigns";

export async function GET() {
  const { error } = await requireStaff();
  if (error) return error;
  return NextResponse.json(await getCampaigns());
}

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  type: z.enum(["EMAIL", "WHATSAPP", "PUSH"]).default("EMAIL"),
  subject: z.string().trim().max(200).optional().nullable(),
  body: z.string().trim().min(1).max(20000),
  scheduledAt: z.string().datetime().optional().nullable(),
});

export async function POST(req: Request) {
  const { error } = await requireStaff();
  if (error) return error;

  try {
    const body = createSchema.parse(await req.json());
    const scheduledAt = body.scheduledAt ? new Date(body.scheduledAt) : null;
    const campaign = await db.campaign.create({
      data: {
        name: body.name,
        type: body.type,
        subject: body.subject || null,
        body: body.body,
        scheduledAt,
        // A future send date parks the campaign in SCHEDULED; everything else
        // starts as a draft and is sent explicitly.
        status: scheduledAt && scheduledAt.getTime() > Date.now() ? "SCHEDULED" : "DRAFT",
      },
    });
    return NextResponse.json(campaign, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
