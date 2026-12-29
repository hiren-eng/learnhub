import { db } from "@/lib/db";
import { z } from "zod";
import type { Prisma } from "@prisma/client";

// Landing pages are stored as a typed block list rather than free-form JSON, so
// the renderer never has to guess at a shape and bad content can't reach the
// public route. Zod is the source of truth; the TS types are derived from it.

export const heroBlockSchema = z.object({
  type: z.literal("hero"),
  heading: z.string().trim().min(1).max(160),
  subheading: z.string().trim().max(400).optional(),
  ctaLabel: z.string().trim().max(60).optional(),
  ctaHref: z.string().trim().max(500).optional(),
});

export const textBlockSchema = z.object({
  type: z.literal("text"),
  body: z.string().trim().min(1).max(4000),
});

export const featuresBlockSchema = z.object({
  type: z.literal("features"),
  items: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        body: z.string().trim().max(400),
      })
    )
    .min(1)
    .max(9),
});

export const ctaBlockSchema = z.object({
  type: z.literal("cta"),
  heading: z.string().trim().min(1).max(160),
  ctaLabel: z.string().trim().min(1).max(60),
  ctaHref: z.string().trim().min(1).max(500),
});

export const blockSchema = z.discriminatedUnion("type", [
  heroBlockSchema,
  textBlockSchema,
  featuresBlockSchema,
  ctaBlockSchema,
]);

export const contentSchema = z.object({ blocks: z.array(blockSchema).max(40) });

export type Block = z.infer<typeof blockSchema>;
export type BlockType = Block["type"];
export type LandingPageContent = z.infer<typeof contentSchema>;

export const BLOCK_TYPES: BlockType[] = ["hero", "text", "features", "cta"];

export const BLOCK_LABELS: Record<BlockType, string> = {
  hero: "Hero",
  text: "Text",
  features: "Features",
  cta: "Call to action",
};

/** A sensible starting point when someone adds a block in the editor. */
export function emptyBlock(type: BlockType): Block {
  switch (type) {
    case "hero":
      return { type: "hero", heading: "Headline goes here", subheading: "", ctaLabel: "", ctaHref: "" };
    case "text":
      return { type: "text", body: "" };
    case "features":
      return { type: "features", items: [{ title: "", body: "" }] };
    case "cta":
      return { type: "cta", heading: "Ready to start?", ctaLabel: "Get started", ctaHref: "/courses" };
  }
}

/** Stored JSON is untrusted at read time — anything unparseable renders empty. */
export function parseContent(value: Prisma.JsonValue | null | undefined): LandingPageContent {
  const parsed = contentSchema.safeParse(value);
  return parsed.success ? parsed.data : { blocks: [] };
}

export interface LandingPageDTO {
  id: string;
  title: string;
  slug: string;
  isPublished: boolean;
  seoTitle: string | null;
  seoDesc: string | null;
  content: LandingPageContent;
  createdAt: string;
  updatedAt: string;
}

type LandingPageRow = {
  id: string;
  title: string;
  slug: string;
  isPublished: boolean;
  seoTitle: string | null;
  seoDesc: string | null;
  content: Prisma.JsonValue;
  createdAt: Date;
  updatedAt: Date;
};

export function serializeLandingPage(row: LandingPageRow): LandingPageDTO {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    isPublished: row.isPublished,
    seoTitle: row.seoTitle,
    seoDesc: row.seoDesc,
    content: parseContent(row.content),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

// ─── Reads ───────────────────────────────────────────────────────────────────
// All fail soft: a missing DB degrades the UI instead of crashing the page.

export async function getLandingPages(): Promise<LandingPageDTO[]> {
  try {
    const rows = await db.landingPage.findMany({ orderBy: { updatedAt: "desc" } });
    return rows.map(serializeLandingPage);
  } catch {
    return [];
  }
}

export async function getLandingPage(id: string): Promise<LandingPageDTO | null> {
  try {
    const row = await db.landingPage.findUnique({ where: { id } });
    return row ? serializeLandingPage(row) : null;
  } catch {
    return null;
  }
}

/** Public route only ever sees published pages. */
export async function getLandingPageBySlug(slug: string): Promise<LandingPageDTO | null> {
  try {
    const row = await db.landingPage.findFirst({ where: { slug, isPublished: true } });
    return row ? serializeLandingPage(row) : null;
  } catch {
    return null;
  }
}

/** Slugify a title and de-duplicate with a numeric suffix. */
export async function uniqueSlug(base: string, exceptId?: string): Promise<string> {
  const root = base || "page";
  let candidate = root;
  for (let i = 2; ; i++) {
    const clash = await db.landingPage.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!clash || clash.id === exceptId) return candidate;
    candidate = `${root}-${i}`;
  }
}
