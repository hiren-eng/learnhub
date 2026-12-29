import { cache } from "react";
import { db } from "@/lib/db";
import type { TopicDTO } from "@/lib/topic-types";

/* One tag vocabulary for Courses, Community and Webinars.
 *
 * Every surface that shows a tag resolves it through here, so "#geo" carries the
 * same label, colour and destination on a post, a course card and a workshop
 * page. Helpers fail soft: a missing DB costs you chips, not the page. */

const topicSelect = {
  slug: true,
  label: true,
  description: true,
  color: true,
  isTrack: true,
  sortOrder: true,
  course: { select: { slug: true, title: true, isPublished: true } },
} as const;

type TopicRow = {
  slug: string;
  label: string;
  description: string | null;
  color: string | null;
  isTrack: boolean;
  sortOrder: number;
  course: { slug: string; title: string; isPublished: boolean } | null;
};

function toTopic(t: TopicRow): TopicDTO {
  return {
    slug: t.slug,
    label: t.label,
    description: t.description,
    color: t.color,
    isTrack: t.isTrack,
    sortOrder: t.sortOrder,
    // An unpublished course isn't a destination — the chip degrades to the
    // tag feed rather than linking members at a 404.
    course: t.course && t.course.isPublished ? { slug: t.course.slug, title: t.course.title } : null,
  };
}

/** All active topics, ordered. Cached per request. */
export const getTopics = cache(async (): Promise<TopicDTO[]> => {
  try {
    const rows = await db.topic.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
      select: topicSelect,
    });
    return rows.map(toTopic);
  } catch {
    return [];
  }
});

/** The tracks that head the course-catalog filter. */
export async function getTracks(): Promise<TopicDTO[]> {
  return (await getTopics()).filter((t) => t.isTrack);
}

export const getTopicMap = cache(async (): Promise<Map<string, TopicDTO>> => {
  const topics = await getTopics();
  return new Map(topics.map((t) => [t.slug, t]));
});

export async function getTopic(slug: string): Promise<TopicDTO | null> {
  return (await getTopicMap()).get(slug.toLowerCase()) ?? null;
}

/**
 * Turns raw tag slugs (a course's topicSlugs, a post's hashtags, a webinar's
 * topics) into chips. Unknown tags are dropped — the chip row is the curated
 * taxonomy, not every hashtag a member has ever typed.
 */
export async function resolveTopics(slugs: string[], limit = 3): Promise<TopicDTO[]> {
  if (slugs.length === 0) return [];
  const map = await getTopicMap();
  const seen = new Set<string>();
  const out: TopicDTO[] = [];
  for (const raw of slugs) {
    const slug = raw.replace(/^#/, "").toLowerCase();
    if (seen.has(slug)) continue;
    seen.add(slug);
    const topic = map.get(slug);
    if (topic) out.push(topic);
    if (out.length >= limit) break;
  }
  return out;
}

/** Resolve for many rows at once without re-reading the map per row. */
export async function resolveTopicsMany(
  lists: string[][],
  limit = 3
): Promise<TopicDTO[][]> {
  const map = await getTopicMap();
  if (map.size === 0) return lists.map(() => []);
  return lists.map((slugs) => {
    const seen = new Set<string>();
    const out: TopicDTO[] = [];
    for (const raw of slugs) {
      const slug = raw.replace(/^#/, "").toLowerCase();
      if (seen.has(slug)) continue;
      seen.add(slug);
      const topic = map.get(slug);
      if (topic) out.push(topic);
      if (out.length >= limit) break;
    }
    return out;
  });
}
