import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireViewer } from "@/lib/community-access";
import { getProfile } from "@/lib/community";
import { isValidUsername } from "@/lib/text";

export async function GET() {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  return NextResponse.json(await getProfile(viewer.id, viewer));
}

const schema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  username: z.string().trim().toLowerCase().max(24).optional().nullable(),
  headline: z.string().trim().max(120).optional().nullable(),
  bio: z.string().trim().max(1000).optional().nullable(),
  location: z.string().trim().max(80).optional().nullable(),
  website: z.string().trim().max(200).optional().nullable(),
  image: z.string().trim().max(500).optional().nullable(),
  coverColor: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional().nullable(),
  interests: z.array(z.string().trim().min(1).max(30)).max(12).optional(),
});

export async function PATCH(req: Request) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  try {
    const body = schema.parse(await req.json());
    if (body.username) {
      if (!isValidUsername(body.username)) {
        return NextResponse.json({ error: "Usernames are 3–24 characters: lowercase letters, numbers, - and _." }, { status: 400 });
      }
      const clash = await db.user.findFirst({ where: { username: body.username, NOT: { id: viewer.id } }, select: { id: true } });
      if (clash) return NextResponse.json({ error: "That username is taken." }, { status: 409 });
    }
    let website = body.website ?? undefined;
    if (website) {
      if (!/^https?:\/\//i.test(website)) website = `https://${website}`;
      try { new URL(website); } catch { return NextResponse.json({ error: "Website must be a valid URL." }, { status: 400 }); }
    }
    await db.user.update({
      where: { id: viewer.id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.username !== undefined ? { username: body.username || null } : {}),
        ...(body.headline !== undefined ? { headline: body.headline || null } : {}),
        ...(body.bio !== undefined ? { bio: body.bio || null } : {}),
        ...(body.location !== undefined ? { location: body.location || null } : {}),
        ...(body.website !== undefined ? { website: website || null } : {}),
        ...(body.image !== undefined ? { image: body.image || null } : {}),
        ...(body.coverColor !== undefined ? { coverColor: body.coverColor || null } : {}),
        ...(body.interests !== undefined ? { interests: body.interests } : {}),
      },
    });
    return NextResponse.json(await getProfile(viewer.id, viewer));
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
