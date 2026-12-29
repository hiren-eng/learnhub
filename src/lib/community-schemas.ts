import { z } from "zod";

// Zod schemas shared by route handlers (route files may only export handlers).
export const spaceSchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/).optional().nullable(),
  description: z.string().trim().max(500).optional().nullable(),
  emoji: z.string().trim().max(8).optional().nullable(),
  color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional().nullable(),
  privacy: z.enum(["PUBLIC", "PRIVATE", "SECRET"]).optional(),
  isLocked: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(1000).optional(),
});
