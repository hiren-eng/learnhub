import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";
import { getCampaign } from "@/lib/campaigns";

type Params = { params: Promise<{ campaignId: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;
  const { campaignId } = await params;
  const campaign = await getCampaign(campaignId);
  if (!campaign) return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
  return NextResponse.json(campaign);
}

const patchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  subject: z.string().trim().max(200).nullable().optional(),
  body: z.string().trim().min(1).max(20000).optional(),
  type: z.enum(["EMAIL", "WHATSAPP", "PUSH"]).optional(),
  scheduledAt: z.string().datetime().nullable().optional(),
  status: z.enum(["DRAFT", "SCHEDULED"]).optional(),
});

export async function PATCH(req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;
  const { campaignId } = await params;

  const existing = await db.campaign.findUnique({ where: { id: campaignId } });
  if (!existing) return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
  // A sent campaign is a record of what went out — editing it would rewrite history.
  if (existing.status === "SENT") {
    return NextResponse.json({ error: "This campaign has already been sent and can't be edited." }, { status: 409 });
  }

  try {
    const body = patchSchema.parse(await req.json());
    const updated = await db.campaign.update({
      where: { id: campaignId },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.subject !== undefined ? { subject: body.subject } : {}),
        ...(body.body !== undefined ? { body: body.body } : {}),
        ...(body.type !== undefined ? { type: body.type } : {}),
        ...(body.scheduledAt !== undefined
          ? { scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : null }
          : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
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
  const { campaignId } = await params;
  try {
    await db.campaign.delete({ where: { id: campaignId } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
  }
}
