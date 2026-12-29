import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/api-auth";
import { getAdminMembers } from "@/lib/admin-members";

export async function GET(req: Request) {
  const { error } = await requireStaff();
  if (error) return error;

  const url = new URL(req.url);
  const result = await getAdminMembers({
    q: url.searchParams.get("q"),
    role: url.searchParams.get("role"),
    status: url.searchParams.get("status"),
    sort: url.searchParams.get("sort"),
    page: Number(url.searchParams.get("page") ?? 1) || 1,
    take: Number(url.searchParams.get("take") ?? 0) || undefined,
  });
  return NextResponse.json(result);
}
