import { z } from "zod";
import { db } from "@/lib/db";

// Shared by the two staff webinar routes. Kept out of the route files because a
// Next route module may only export HTTP handlers and route config.

export const webinarBodySchema = z.object({
  title: z.string().trim().min(3).max(160),
  slug: z.string().trim().max(120).optional(),
  summary: z.string().trim().max(300).optional().nullable(),
  promise: z.string().trim().max(2000).optional().nullable(),
  /** Accepts either an ISO string or the value of a datetime-local input. */
  startsAt: z.string().min(10),
  durationMins: z.number().int().min(10).max(600).default(60),
  hostIds: z.array(z.string()).max(6).default([]),
  isFree: z.boolean().default(true),
  price: z.number().min(0).default(0),
  capacity: z.number().int().min(1).max(100000).nullable().default(null),
  replayUrl: z.string().trim().nullable().default(null),
  isPublished: z.boolean().default(false),
  topicSlugs: z.array(z.string()).max(6).default([]),
  ogImage: z.string().trim().nullable().default(null),
});

export type WebinarBody = z.infer<typeof webinarBodySchema>;

/** The slug is the ad URL, so it must be unique and stable once shared. */
export async function uniqueWebinarSlug(base: string, ignoreId?: string): Promise<string> {
  let candidate = base;
  for (let n = 2; n < 100; n++) {
    const clash = await db.webinar.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!clash || clash.id === ignoreId) return candidate;
    candidate = `${base}-${n}`;
  }
  return `${base}-${Date.now()}`;
}
