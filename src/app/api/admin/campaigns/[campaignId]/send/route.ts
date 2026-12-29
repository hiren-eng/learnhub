import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";
import { campaignHtml, parseAudience, resolveAudience } from "@/lib/campaigns";
import { defaultFrom, sendBulk } from "@/lib/mailer";

type Params = { params: Promise<{ campaignId: string }> };

// The audience isn't stored on the campaign (no column for it), so the sender
// supplies it here; the wizard carries the selection through to this call.
const schema = z.object({ audience: z.string().trim().max(64).optional() });

export async function POST(req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;
  const { campaignId } = await params;

  const campaign = await db.campaign.findUnique({ where: { id: campaignId } });
  if (!campaign) return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
  if (campaign.status === "SENT") {
    return NextResponse.json(
      { error: "This campaign has already been sent." },
      { status: 409 }
    );
  }

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  const audience = parseAudience(parsed.success ? parsed.data.audience : "all");

  const recipients = await resolveAudience(audience);
  if (recipients.length === 0) {
    return NextResponse.json({ error: "That audience has no members with an email address." }, { status: 400 });
  }

  const subject = campaign.subject?.trim() || campaign.name;
  const outcomes = await sendBulk(
    recipients.map((r) => ({ userId: r.id, email: r.email, name: r.name })),
    (r) => ({ subject, html: campaignHtml(campaign.body, r.name) }),
    defaultFrom()
  );

  const delivered = outcomes.filter((o) => o.ok);
  const failed = outcomes.length - delivered.length;
  const simulated = delivered.some((o) => o.simulated);

  // One SENT stat per recipient that actually went out.
  if (delivered.length > 0) {
    await db.campaignStat.createMany({
      data: delivered.map((o) => ({ campaignId, userId: o.userId, action: "SENT" as const })),
    });
  }

  const allFailed = delivered.length === 0;
  await db.campaign.update({
    where: { id: campaignId },
    data: {
      status: allFailed ? "FAILED" : "SENT",
      sentAt: allFailed ? null : new Date(),
      recipients: delivered.length,
    },
  });

  return NextResponse.json(
    { sent: delivered.length, failed, simulated, audience },
    { status: allFailed ? 502 : 200 }
  );
}
