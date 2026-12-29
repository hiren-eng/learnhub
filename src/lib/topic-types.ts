// Shared taxonomy types — safe to import from both server components and
// "use client" components (no Prisma imports here), mirroring the
// community-types.ts / community.ts split.

export interface TopicDTO {
  slug: string;
  label: string;
  description: string | null;
  color: string | null;
  /** Tracks head the course-catalog filter; other topics are tags only. */
  isTrack: boolean;
  sortOrder: number;
  /** The course this tag deep-links to, once one is wired up. */
  course: { slug: string; title: string } | null;
}

/**
 * A tag chip goes to the course it represents when there is one — that is the
 * whole point of the shared taxonomy (a post tagged #geo lands on the GEO
 * course). Otherwise it falls back to the community feed filtered by the tag.
 */
export function topicHref(topic: TopicDTO): string {
  return topic.course
    ? `/courses/${topic.course.slug}`
    : `/community?tag=${encodeURIComponent(topic.slug)}`;
}

/** The seed vocabulary. Adding a vertical is a row here — never a code change. */
export const DEFAULT_TOPICS: {
  slug: string;
  label: string;
  description: string;
  color: string;
  isTrack: boolean;
  sortOrder: number;
  isActive: boolean;
}[] = [
  {
    slug: "seo",
    label: "SEO",
    description: "Classic search: crawling, indexing, content and links.",
    color: "#d2531f",
    isTrack: true,
    sortOrder: 0,
    isActive: true,
  },
  {
    slug: "aeo",
    label: "AEO",
    description: "Answer engine optimisation — being the answer, not a blue link.",
    color: "#3d6b8f",
    isTrack: true,
    sortOrder: 1,
    isActive: true,
  },
  {
    slug: "geo",
    label: "GEO",
    description: "Generative engine optimisation — what models say about a brand.",
    color: "#5b5391",
    isTrack: true,
    sortOrder: 2,
    isActive: true,
  },
  {
    // The second vertical, pre-wired and switched off. Flip isActive when the
    // track is ready — nothing else has to change.
    slug: "google-ads",
    label: "Google Ads",
    description: "Paid search: structure, bidding and measurement.",
    color: "#6f7f4a",
    isTrack: true,
    sortOrder: 3,
    isActive: false,
  },
  {
    slug: "audit",
    label: "Audits",
    description: "Teardowns and audit walkthroughs.",
    color: "#b07d3a",
    isTrack: false,
    sortOrder: 10,
    isActive: true,
  },
  {
    slug: "case-study",
    label: "Case studies",
    description: "Real client work, with the numbers.",
    color: "#3f7a6d",
    isTrack: false,
    sortOrder: 11,
    isActive: true,
  },
];
