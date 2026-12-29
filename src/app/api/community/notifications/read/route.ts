import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireViewer } from "@/lib/community-access";

const schema = z.object({ ids: z.array(z.string().length(24)).max(200).optional() });

export async function POST(req: Request) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const { ids } = schema.parse(await req.json().catch(() => ({})));
  const result = await db.notification.updateMany({
    where: { userId: viewer.id, isRead: false, ...(ids?.length ? { id: { in: ids } } : {}) },
    data: { isRead: true },
  });
  return NextResponse.json({ updated: result.count });
}
