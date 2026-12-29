import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api-auth";
import { getTopics } from "@/lib/topics";

export const runtime = "nodejs";

/* The shared taxonomy, for forms that need to offer it (the new-course form,
 * and anything added later). Read-only: topics are edited in the seed, and every
 * surface that renders one resolves it through src/lib/topics.ts. */

export async function GET() {
  const { error } = await requireUser();
  if (error) return error;

  const topics = await getTopics();
  return NextResponse.json({
    topics: topics.map((t) => ({ slug: t.slug, label: t.label, isTrack: t.isTrack })),
  });
}
