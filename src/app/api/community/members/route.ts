import { NextResponse } from "next/server";
import { requireViewer } from "@/lib/community-access";
import { getMembers } from "@/lib/community";

export async function GET(req: Request) {
  const { error } = await requireViewer();
  if (error) return error;
  const url = new URL(req.url);
  const sortParam = url.searchParams.get("sort");
  const result = await getMembers({
    q: url.searchParams.get("q"),
    role: url.searchParams.get("role"),
    sort: sortParam === "points" || sortParam === "name" ? sortParam : "newest",
    page: Number(url.searchParams.get("page") ?? 1) || 1,
    take: Number(url.searchParams.get("take") ?? 0) || undefined,
  });
  return NextResponse.json(result);
}
