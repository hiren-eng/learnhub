import { NextResponse } from "next/server";
import { requireViewer } from "@/lib/community-access";
import { getLeaderboard } from "@/lib/community";

export async function GET(req: Request) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const p = new URL(req.url).searchParams.get("period");
  const period = p === "week" || p === "month" ? p : "all";
  return NextResponse.json(await getLeaderboard(period, 50, viewer.id));
}
