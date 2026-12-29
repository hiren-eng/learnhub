import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { isStaff, requireViewer } from "@/lib/community-access";
import { getCommunity, serializeCommunity } from "@/lib/community";

export async function GET() {
  const { error } = await requireViewer();
  if (error) return error;
  return NextResponse.json(await getCommunity());
}

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  tagline: z.string().trim().max(140).optional().nullable(),
  description: z.string().trim().max(1000).optional().nullable(),
  image: z.string().trim().max(500).optional().nullable(),
  primaryColor: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional().nullable(),
  welcomeMessage: z.string().trim().max(600).optional().nullable(),
  privacy: z.enum(["PUBLIC", "PRIVATE", "SECRET"]).optional(),
  sidebarLinks: z.array(z.object({ label: z.string().trim().min(1).max(40), url: z.string().trim().min(1).max(300) })).max(12).optional(),
});

export async function PATCH(req: Request) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  if (!isStaff(viewer.role)) return NextResponse.json({ error: "Only staff can change community settings." }, { status: 403 });
  try {
    const body = schema.parse(await req.json());
    const community = await getCommunity();
    const updated = await db.community.update({
      where: { id: community.id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.tagline !== undefined ? { tagline: body.tagline } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.image !== undefined ? { image: body.image } : {}),
        ...(body.primaryColor !== undefined ? { primaryColor: body.primaryColor } : {}),
        ...(body.welcomeMessage !== undefined ? { welcomeMessage: body.welcomeMessage } : {}),
        ...(body.privacy !== undefined ? { privacy: body.privacy } : {}),
        ...(body.sidebarLinks !== undefined ? { sidebarLinks: body.sidebarLinks } : {}),
      },
    });
    return NextResponse.json(serializeCommunity(updated));
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
