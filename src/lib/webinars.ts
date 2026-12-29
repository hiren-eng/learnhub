import { db } from "@/lib/db";
import { resolveTopicsMany } from "@/lib/topics";
import type { WebinarDTO, WebinarHostDTO } from "@/lib/webinar-types";

/* Read helpers for /webinars and the standalone workshop landing pages.
 * Fail soft: a missing DB shows an empty schedule, never a 500 on a page that
 * ad traffic is pointed at. */

type WebinarRow = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  promise: string | null;
  startsAt: Date;
  durationMins: number;
  hostIds: string[];
  isFree: boolean;
  price: number;
  capacity: number | null;
  registrationsCount: number;
  replayUrl: string | null;
  topicSlugs: string[];
  ogImage: string | null;
};

const webinarSelect = {
  id: true,
  slug: true,
  title: true,
  summary: true,
  promise: true,
  startsAt: true,
  durationMins: true,
  hostIds: true,
  isFree: true,
  price: true,
  capacity: true,
  registrationsCount: true,
  replayUrl: true,
  topicSlugs: true,
  ogImage: true,
} as const;

/**
 * Replays are a retention incentive for joining, so they are gated behind a
 * member login and never publicly viewable (feedback §5). One helper so the
 * rule can be tightened to "active membership" in a single place later.
 */
export function canWatchReplays(viewer: { id: string } | null | undefined): boolean {
  return !!viewer;
}

async function serialize(rows: WebinarRow[], canWatch: boolean): Promise<WebinarDTO[]> {
  if (rows.length === 0) return [];

  const hostIds = Array.from(new Set(rows.flatMap((r) => r.hostIds)));
  const hosts = hostIds.length
    ? await db.user
        .findMany({
          where: { id: { in: hostIds } },
          select: { id: true, name: true, image: true, headline: true },
        })
        .catch(() => [])
    : [];
  const hostMap = new Map<string, WebinarHostDTO>(
    hosts.map((h) => [h.id, { id: h.id, name: h.name ?? "Host", image: h.image, headline: h.headline }])
  );

  const topicLists = await resolveTopicsMany(rows.map((r) => r.topicSlugs));
  const now = Date.now();

  return rows.map((r, i) => {
    const endsAt = r.startsAt.getTime() + r.durationMins * 60_000;
    const isPast = endsAt < now;
    const seatsLeft = r.capacity === null ? null : Math.max(0, r.capacity - r.registrationsCount);
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      summary: r.summary,
      promise: r.promise,
      startsAt: r.startsAt.toISOString(),
      durationMins: r.durationMins,
      hosts: r.hostIds.map((id) => hostMap.get(id)).filter((h): h is WebinarHostDTO => !!h),
      isFree: r.isFree || r.price <= 0,
      price: r.price,
      capacity: r.capacity,
      registrationsCount: r.registrationsCount,
      seatsLeft,
      isFull: seatsLeft !== null && seatsLeft === 0,
      isPast,
      hasReplay: !!r.replayUrl,
      replayUrl: canWatch ? r.replayUrl : null,
      topics: topicLists[i],
      ogImage: r.ogImage,
    };
  });
}

/** Sessions that haven't finished yet, soonest first. */
export async function getUpcomingWebinars(take = 20): Promise<WebinarDTO[]> {
  try {
    const rows = await db.webinar.findMany({
      where: { isPublished: true, startsAt: { gte: new Date(Date.now() - 4 * 3600_000) } },
      orderBy: { startsAt: "asc" },
      take,
      select: webinarSelect,
    });
    return serialize(rows, false);
  } catch {
    return [];
  }
}

/** Finished sessions, most recent first — the replay archive. */
export async function getPastWebinars(take = 20, canWatch = false): Promise<WebinarDTO[]> {
  try {
    const rows = await db.webinar.findMany({
      where: { isPublished: true, startsAt: { lt: new Date(Date.now() - 4 * 3600_000) } },
      orderBy: { startsAt: "desc" },
      take,
      select: webinarSelect,
    });
    return serialize(rows, canWatch);
  } catch {
    return [];
  }
}

export async function getWebinarBySlug(slug: string, canWatch = false): Promise<WebinarDTO | null> {
  try {
    const row = await db.webinar.findFirst({
      where: { slug, isPublished: true },
      select: webinarSelect,
    });
    if (!row) return null;
    return (await serialize([row], canWatch))[0] ?? null;
  } catch {
    return null;
  }
}

/** Every published slug — used to pre-generate the workshop landing pages. */
export async function getPublishedWebinarSlugs(): Promise<string[]> {
  try {
    const rows = await db.webinar.findMany({ where: { isPublished: true }, select: { slug: true } });
    return rows.map((r) => r.slug);
  } catch {
    return [];
  }
}
