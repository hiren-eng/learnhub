import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isStaff, requireViewer } from "@/lib/community-access";
import { getSpaceById, getSpaceMembers } from "@/lib/community";
import { spaceSchema } from "@/lib/community-schemas";

type Params = { params: Promise<{ spaceId: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const { spaceId } = await params;
  const space = await getSpaceById(spaceId, viewer);
  if (!space || (space.privacy === "SECRET" && !space.canView)) return NextResponse.json({ error: "Space not found." }, { status: 404 });
  const members = space.canView ? await getSpaceMembers(spaceId, "APPROVED", 12) : [];
  return NextResponse.json({ ...space, members });
}

export async function PATCH(req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  if (!isStaff(viewer.role)) return NextResponse.json({ error: "Only staff can edit spaces." }, { status: 403 });
  const { spaceId } = await params;
  try {
    const body = spaceSchema.partial().parse(await req.json());
    if (body.slug) {
      const clash = await db.space.findFirst({ where: { slug: body.slug, NOT: { id: spaceId } } });
      if (clash) return NextResponse.json({ error: "That URL slug is already in use." }, { status: 409 });
    }
    await db.space.update({
      where: { id: spaceId },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.slug ? { slug: body.slug } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.emoji !== undefined ? { emoji: body.emoji } : {}),
        ...(body.color !== undefined ? { color: body.color } : {}),
        ...(body.privacy !== undefined ? { privacy: body.privacy } : {}),
        ...(body.isLocked !== undefined ? { isLocked: body.isLocked } : {}),
        ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
      },
    });
    return NextResponse.json(await getSpaceById(spaceId, viewer));
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  if (!isStaff(viewer.role)) return NextResponse.json({ error: "Only staff can delete spaces." }, { status: 403 });
  const { spaceId } = await params;
  try {
    await db.space.delete({ where: { id: spaceId } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Space not found." }, { status: 404 });
  }
}
