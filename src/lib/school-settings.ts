import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import { isRazorpayConfigured } from "@/lib/razorpay";
import { mailerConfigured } from "@/lib/mailer";

// The school's own configuration — one singleton row keyed `default`, so it can
// be upserted without tracking an id. Mirrors getCommunity() in lib/community.ts.

export const SETTINGS_KEY = "default";

export interface NotificationPrefs {
  enrollment: boolean;
  completion: boolean;
  community: boolean;
  weekly: boolean;
  product: boolean;
  tips: boolean;
}

export const DEFAULT_NOTIFICATIONS: NotificationPrefs = {
  enrollment: true,
  completion: true,
  community: true,
  weekly: false,
  product: false,
  tips: false,
};

export interface SchoolSettingsDTO {
  id: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  supportEmail: string | null;
  timezone: string;
  language: string;
  subdomain: string | null;
  customDomain: string | null;
  fromName: string | null;
  fromEmail: string | null;
  notifications: NotificationPrefs;
  updatedAt: string;
}

type SettingsRow = {
  id: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  supportEmail: string | null;
  timezone: string;
  language: string;
  subdomain: string | null;
  customDomain: string | null;
  fromName: string | null;
  fromEmail: string | null;
  notifications: Prisma.JsonValue | null;
  updatedAt: Date;
};

function parseNotifications(value: Prisma.JsonValue | null): NotificationPrefs {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { ...DEFAULT_NOTIFICATIONS };
  const raw = value as Record<string, unknown>;
  const out = { ...DEFAULT_NOTIFICATIONS };
  for (const key of Object.keys(DEFAULT_NOTIFICATIONS) as (keyof NotificationPrefs)[]) {
    if (typeof raw[key] === "boolean") out[key] = raw[key] as boolean;
  }
  return out;
}

export function serializeSchoolSettings(row: SettingsRow): SchoolSettingsDTO {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    logoUrl: row.logoUrl,
    supportEmail: row.supportEmail,
    timezone: row.timezone,
    language: row.language,
    subdomain: row.subdomain,
    customDomain: row.customDomain,
    fromName: row.fromName,
    fromEmail: row.fromEmail,
    notifications: parseNotifications(row.notifications),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const FALLBACK: SchoolSettingsDTO = {
  id: "",
  name: "LearnHub Academy",
  description: null,
  logoUrl: null,
  supportEmail: null,
  timezone: "UTC",
  language: "en",
  subdomain: null,
  customDomain: null,
  fromName: null,
  fromEmail: null,
  notifications: { ...DEFAULT_NOTIFICATIONS },
  updatedAt: new Date(0).toISOString(),
};

/** Reads the singleton, creating it with defaults the first time it's needed. */
export async function getSchoolSettings(): Promise<SchoolSettingsDTO> {
  try {
    const existing = await db.schoolSettings.findUnique({ where: { key: SETTINGS_KEY } });
    if (existing) return serializeSchoolSettings(existing);

    const created = await db.schoolSettings.create({
      data: {
        key: SETTINGS_KEY,
        name: "LearnHub Academy",
        description:
          "Practical, project-based courses in web development and design — built for working professionals.",
        timezone: "UTC",
        language: "en",
        notifications: DEFAULT_NOTIFICATIONS as unknown as Prisma.InputJsonValue,
      },
    });
    return serializeSchoolSettings(created);
  } catch (err) {
    console.error("[school-settings] getSchoolSettings failed:", (err as Error).message);
    return FALLBACK;
  }
}

/**
 * Which third-party services are actually configured, derived from env vars.
 * Computed on the server only — the values themselves never reach the client.
 */
export interface IntegrationStatus {
  razorpay: boolean;
  resend: boolean;
  pusher: boolean;
  google: boolean;
}

/**
 * A value counts as configured only if it's present AND doesn't look like a
 * scaffold placeholder. The pattern is deliberately **unanchored**: `.env`
 * ships values like `sk_test_placeholder` where the giveaway sits at the end,
 * and an anchored test reported those as "Connected" — a lie the operator
 * would act on.
 */
function configured(value?: string): boolean {
  const v = value?.trim().replace(/^["']|["']$/g, "");
  if (!v) return false;
  return !/(your[-_ ]?|xxx+|change[-_ ]?me|todo|placeholder|^<.*>$)/i.test(v);
}

export function getIntegrationStatus(): IntegrationStatus {
  return {
    // Razorpay and Resend reuse the very predicates their runtime paths use, so
    // this panel can never disagree with what checkout and the mailer do.
    razorpay: isRazorpayConfigured(),
    resend: mailerConfigured(),
    // Pusher and Google need every part present, not just the public id.
    pusher:
      configured(process.env.PUSHER_APP_ID) &&
      configured(process.env.PUSHER_KEY) &&
      configured(process.env.PUSHER_SECRET),
    google:
      configured(process.env.GOOGLE_CLIENT_ID) &&
      configured(process.env.GOOGLE_CLIENT_SECRET),
  };
}
