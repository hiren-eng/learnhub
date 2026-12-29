import { NextResponse } from "next/server";
import { requireViewer } from "@/lib/community-access";
import { searchCommunity } from "@/lib/community";

export async function GET(req: Request) {
  const { viewer, error } = await requireViewer();
  if (error) return error;
  const q = new URL(req.url).searchParams.get("q") ?? "";
  return NextResponse.json(await searchCommunity(q, viewer));
}
