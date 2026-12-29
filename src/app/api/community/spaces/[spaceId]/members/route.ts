import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireViewer } from "@/lib/community-access";
import { getSpaceById, getSpaceMembers } from "@/lib/community";
import { notify } from "@/lib/notify";

type Params = { params: Promise<{ spaceId: string }> };

export async function GET(req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const { spaceId } = await params;
  const space = await getSpaceById(spaceId, viewer);
  if (!space || !space.canView) return NextResponse.json({ error: "Space not found." }, { status: 404 });
  const status = new URL(req.url).searchParams.get("status");
  const wanted = status === "PENDING" || status === "BLOCKED" ? status : "APPROVED";
  if (wanted !== "APPROVED" && !space.canModerate) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  return NextResponse.json(await getSpaceMembers(spaceId, wanted));
}

const schema = z.object({
  userId: z.string().length(24),
  status: z.enum(["PENDING", "APPROVED", "BLOCKED", "REMOVED"]).optional(),
  role: z.enum(["MEMBER", "MODERATOR"]).optional(),
});

export async function PATCH(req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const { spaceId } = await params;
  const space = await getSpaceById(spaceId, viewer);
  if (!space || !space.canModerate) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  try {
    const body = schema.parse(await req.json());
    if (body.status === "REMOVED") {
      await db.spaceMember.deleteMany({ where: { spaceId, userId: body.userId } });
      return NextResponse.json({ success: true });
    }
    const existing = await db.spaceMember.findUnique({ where: { spaceId_userId: { spaceId, userId: body.userId } } });
    const member = await db.spaceMember.upsert({
      where: { spaceId_userId: { spaceId, userId: body.userId } },
      update: { ...(body.status ? { status: body.status } : {}), ...(body.role ? { role: body.role } : {}) },
      create: { spaceId, userId: body.userId, status: body.status ?? "APPROVED", role: body.role ?? "MEMBER" },
    });
    if (body.status === "APPROVED" && existing?.status !== "APPROVED") {
      await notify({
        userId: body.userId,
        actorId: viewer.id,
        type: "SPACE_APPROVED",
        title: `You're in! Welcome to ${space.name}`,
        body: existing?.status === "PENDING" ? "Your request to join was approved." : "You were added to the space.",
        link: `/community/space/${space.slug}`,
      });
    }
    return NextResponse.json({ userId: member.userId, status: member.status, role: member.role });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
