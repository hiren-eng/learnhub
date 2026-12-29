import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";
import { deleteMemberDeep, isLastAdmin } from "@/lib/admin-members";

type Params = { params: Promise<{ userId: string }> };

const patchSchema = z.object({
  role: z.enum(["ADMIN", "INSTRUCTOR", "STUDENT"]).optional(),
});

export async function PATCH(req: Request, { params }: Params) {
  const { session, error } = await requireStaff();
  if (error) return error;

  const { userId } = await params;

  // Two foot-guns worth blocking outright: locking yourself out of your own
  // panel, and removing the school's only administrator.
  if (userId === session.user.id) {
    return NextResponse.json({ error: "You can't change your own role." }, { status: 400 });
  }

  let body: z.infer<typeof patchSchema>;
  try {
    body = patchSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body.role) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  const target = await db.user.findUnique({ where: { id: userId }, select: { id: true, role: true } });
  if (!target) return NextResponse.json({ error: "Member not found." }, { status: 404 });

  if (body.role !== "ADMIN" && (await isLastAdmin(userId))) {
    return NextResponse.json(
      { error: "This is the only admin left. Promote someone else before changing this role." },
      { status: 400 }
    );
  }

  const updated = await db.user.update({
    where: { id: userId },
    data: { role: body.role },
    select: { id: true, name: true, email: true, role: true },
  });
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: Params) {
  const { session, error } = await requireStaff();
  if (error) return error;

  const { userId } = await params;

  if (userId === session.user.id) {
    return NextResponse.json({ error: "You can't remove your own account." }, { status: 400 });
  }

  const target = await db.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!target) return NextResponse.json({ error: "Member not found." }, { status: 404 });

  if (await isLastAdmin(userId)) {
    return NextResponse.json(
      { error: "This is the only admin left. Promote someone else before removing this account." },
      { status: 400 }
    );
  }

  try {
    await deleteMemberDeep(userId);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[admin/members] delete failed:", (err as Error).message);
    return NextResponse.json({ error: "Couldn't remove this member. Try again." }, { status: 500 });
  }
}
