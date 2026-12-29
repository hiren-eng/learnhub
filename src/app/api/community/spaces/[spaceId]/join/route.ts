import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { isStaff, requireViewer } from "@/lib/community-access";
import { getSpaceById } from "@/lib/community";
import { notifyMany } from "@/lib/notify";

const schema = z.object({ action: z.enum(["join", "leave"]).default("join") });
type Params = { params: Promise<{ spaceId: string }> };

export async function POST(req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const { spaceId } = await params;
  const space = await getSpaceById(spaceId, viewer);
  if (!space || (space.privacy === "SECRET" && !space.canView)) return NextResponse.json({ error: "Space not found." }, { status: 404 });

  const { action } = schema.parse(await req.json().catch(() => ({})));

  if (action === "leave") {
    await db.spaceMember.deleteMany({ where: { spaceId, userId: viewer.id, status: { not: "BLOCKED" } } });
    return NextResponse.json({ status: "NONE" });
  }

  if (space.viewerStatus === "BLOCKED") return NextResponse.json({ error: "You can't join this space." }, { status: 403 });
  if (space.viewerStatus === "APPROVED" || space.viewerStatus === "PENDING") return NextResponse.json({ status: space.viewerStatus });

  const status = space.privacy === "PUBLIC" || isStaff(viewer.role) ? "APPROVED" : space.privacy === "PRIVATE" ? "PENDING" : null;
  if (!status) return NextResponse.json({ error: "This space is invite-only." }, { status: 403 });

  await db.spaceMember.upsert({
    where: { spaceId_userId: { spaceId, userId: viewer.id } },
    update: { status },
    create: { spaceId, userId: viewer.id, status },
  });

  if (status === "PENDING") {
    const [staff, mods] = await Promise.all([
      db.user.findMany({ where: { role: { in: ["ADMIN", "INSTRUCTOR"] } }, select: { id: true } }),
      db.spaceMember.findMany({ where: { spaceId, role: "MODERATOR", status: "APPROVED" }, select: { userId: true } }),
    ]);
    await notifyMany([...staff.map((s) => s.id), ...mods.map((m) => m.userId)], {
      actorId: viewer.id,
      type: "SPACE_REQUEST",
      title: `${viewer.name} requested to join ${space.name}`,
      body: "Review the request in the space's Members tab.",
      link: `/community/space/${space.slug}?tab=requests`,
    });
  }
  return NextResponse.json({ status });
}
