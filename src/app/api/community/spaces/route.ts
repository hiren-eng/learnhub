import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isStaff, requireViewer } from "@/lib/community-access";
import { getCommunity, getSpaceById, getSpaces } from "@/lib/community";
import { slugify } from "@/lib/utils";
import { spaceSchema } from "@/lib/community-schemas";

export async function GET() {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  return NextResponse.json(await getSpaces(viewer));
}

export async function POST(req: Request) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  if (!isStaff(viewer.role)) return NextResponse.json({ error: "Only staff can create spaces." }, { status: 403 });

  try {
    const body = spaceSchema.parse(await req.json());
    const community = await getCommunity();
    const base = body.slug || slugify(body.name) || "space";
    let slug = base;
    for (let i = 2; await db.space.findUnique({ where: { slug } }); i++) slug = `${base}-${i}`;
    const count = await db.space.count();
    const space = await db.space.create({
      data: {
        communityId: community.id,
        name: body.name,
        slug,
        description: body.description ?? null,
        emoji: body.emoji ?? null,
        color: body.color ?? null,
        privacy: body.privacy ?? "PUBLIC",
        isLocked: body.isLocked ?? false,
        sortOrder: body.sortOrder ?? count,
      },
    });
    return NextResponse.json(await getSpaceById(space.id, viewer), { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
