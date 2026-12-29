import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";
import {
  DEFAULT_NOTIFICATIONS,
  SETTINGS_KEY,
  getSchoolSettings,
  serializeSchoolSettings,
} from "@/lib/school-settings";

export async function GET() {
  const { error } = await requireStaff();
  if (error) return error;
  return NextResponse.json(await getSchoolSettings());
}

const notificationSchema = z.object({
  enrollment: z.boolean(),
  completion: z.boolean(),
  community: z.boolean(),
  weekly: z.boolean(),
  product: z.boolean(),
  tips: z.boolean(),
});

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(1000).optional().nullable(),
  logoUrl: z.string().trim().max(500).optional().nullable(),
  supportEmail: z.string().trim().email().optional().nullable().or(z.literal("")),
  timezone: z.string().trim().max(64).optional(),
  language: z.string().trim().max(16).optional(),
  subdomain: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{1,38}$/, "Use 2–39 characters: lowercase letters, numbers and hyphens.")
    .optional()
    .nullable()
    .or(z.literal("")),
  customDomain: z.string().trim().max(253).optional().nullable().or(z.literal("")),
  fromName: z.string().trim().max(80).optional().nullable(),
  fromEmail: z.string().trim().email().optional().nullable().or(z.literal("")),
  notifications: notificationSchema.partial().optional(),
});

/** Strips protocol, path and trailing dots/slashes from a pasted domain. */
function normaliseDomain(value: string): string {
  return value
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .replace(/\.+$/, "")
    .trim()
    .toLowerCase();
}

export async function PATCH(req: Request) {
  const { error } = await requireStaff();
  if (error) return error;

  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await req.json());
  } catch (err) {
    const first = err instanceof z.ZodError ? err.issues[0]?.message : null;
    return NextResponse.json({ error: first || "Invalid request." }, { status: 400 });
  }

  const current = await getSchoolSettings();

  // Empty strings mean "clear this field" rather than "set to empty".
  const blankToNull = (v: string | null | undefined) =>
    v === undefined ? undefined : v === null || v === "" ? null : v;

  const subdomain = blankToNull(body.subdomain);
  if (subdomain) {
    const clash = await db.schoolSettings.findFirst({
      where: { subdomain, NOT: { key: SETTINGS_KEY } },
      select: { id: true },
    });
    if (clash) return NextResponse.json({ error: "That subdomain is already taken." }, { status: 409 });
  }

  const customDomainRaw = blankToNull(body.customDomain);
  const customDomain =
    customDomainRaw === undefined ? undefined : customDomainRaw === null ? null : normaliseDomain(customDomainRaw) || null;

  if (customDomain && !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(customDomain)) {
    return NextResponse.json({ error: "Enter a domain like academy.yourdomain.com." }, { status: 400 });
  }

  const notifications = body.notifications
    ? ({ ...DEFAULT_NOTIFICATIONS, ...current.notifications, ...body.notifications } as unknown as Prisma.InputJsonValue)
    : undefined;

  try {
    const updated = await db.schoolSettings.update({
      where: { key: SETTINGS_KEY },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.description !== undefined ? { description: blankToNull(body.description) } : {}),
        ...(body.logoUrl !== undefined ? { logoUrl: blankToNull(body.logoUrl) } : {}),
        ...(body.supportEmail !== undefined ? { supportEmail: blankToNull(body.supportEmail) } : {}),
        ...(body.timezone !== undefined ? { timezone: body.timezone } : {}),
        ...(body.language !== undefined ? { language: body.language } : {}),
        ...(subdomain !== undefined ? { subdomain } : {}),
        ...(customDomain !== undefined ? { customDomain } : {}),
        ...(body.fromName !== undefined ? { fromName: blankToNull(body.fromName) } : {}),
        ...(body.fromEmail !== undefined ? { fromEmail: blankToNull(body.fromEmail) } : {}),
        ...(notifications !== undefined ? { notifications } : {}),
      },
    });
    return NextResponse.json(serializeSchoolSettings(updated));
  } catch (err) {
    console.error("[admin/settings] update failed:", (err as Error).message);
    return NextResponse.json({ error: "Couldn't save settings. Try again." }, { status: 500 });
  }
}
