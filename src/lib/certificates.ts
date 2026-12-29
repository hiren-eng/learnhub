import { db } from "@/lib/db";
import { escapeHtml } from "@/lib/campaigns";

// Certificates: templates, issuance on course completion, and rendering.
// Issuance is called from the progress route and must never break a learner's
// lesson completion, so it swallows its own failures.

export const CERTIFICATE_PLACEHOLDERS = [
  "{{studentName}}",
  "{{courseTitle}}",
  "{{issuedAt}}",
  "{{certificateId}}",
] as const;

const DEFAULT_TEMPLATE_HTML = `<section class="certificate">
  <p class="eyebrow">Certificate of completion</p>
  <p class="lead">This certifies that</p>
  <h1 class="name">{{studentName}}</h1>
  <p class="lead">has successfully completed</p>
  <h2 class="course">{{courseTitle}}</h2>
  <p class="issued">Issued {{issuedAt}}</p>
  <p class="serial">{{certificateId}}</p>
</section>`;

// ─── Templates ───────────────────────────────────────────────────────────────

export interface TemplateRow {
  id: string;
  name: string;
  htmlBody: string;
  logoUrl: string | null;
  signatureUrl: string | null;
  isDefault: boolean;
  usedCount: number;
  createdAt: string;
}

export async function getTemplates(): Promise<TemplateRow[]> {
  try {
    const templates = await db.certificateTemplate.findMany({
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      include: { _count: { select: { certificates: true } } },
    });
    return templates.map((t) => ({
      id: t.id,
      name: t.name,
      htmlBody: t.htmlBody,
      logoUrl: t.logoUrl,
      signatureUrl: t.signatureUrl,
      isDefault: t.isDefault,
      usedCount: t._count.certificates,
      createdAt: t.createdAt.toISOString(),
    }));
  } catch {
    return [];
  }
}

/**
 * The template new certificates use. Creates a starter template the first time
 * one is needed so issuance never fails for want of configuration.
 */
export async function getOrCreateDefaultTemplate() {
  const existing = await db.certificateTemplate.findFirst({
    where: { isDefault: true },
    orderBy: { createdAt: "asc" },
  });
  if (existing) return existing;

  const any = await db.certificateTemplate.findFirst({ orderBy: { createdAt: "asc" } });
  if (any) {
    return db.certificateTemplate.update({ where: { id: any.id }, data: { isDefault: true } });
  }

  return db.certificateTemplate.create({
    data: { name: "Classic", htmlBody: DEFAULT_TEMPLATE_HTML, isDefault: true },
  });
}

/** Exactly one template carries isDefault. */
export async function setDefaultTemplate(templateId: string) {
  await db.certificateTemplate.updateMany({
    where: { isDefault: true, NOT: { id: templateId } },
    data: { isDefault: false },
  });
  return db.certificateTemplate.update({ where: { id: templateId }, data: { isDefault: true } });
}

export { DEFAULT_TEMPLATE_HTML };

// ─── Issuance ────────────────────────────────────────────────────────────────

/**
 * Issues a certificate once a learner has completed a course. Idempotent: the
 * unique (userId, courseId) index means a repeat call returns the existing row.
 * Never throws — a certificate problem must not fail lesson progress.
 */
export async function issueCertificateIfEarned(
  userId: string,
  courseId: string
): Promise<string | null> {
  try {
    const existing = await db.certificate.findUnique({
      where: { userId_courseId: { userId, courseId } },
      select: { id: true },
    });
    if (existing) return existing.id;

    const template = await getOrCreateDefaultTemplate();
    const created = await db.certificate.create({
      data: { userId, courseId, templateId: template.id },
      select: { id: true },
    });
    return created.id;
  } catch (err) {
    // A racing request may win the unique index — treat that as success.
    try {
      const raced = await db.certificate.findUnique({
        where: { userId_courseId: { userId, courseId } },
        select: { id: true },
      });
      if (raced) return raced.id;
    } catch {
      /* fall through */
    }
    console.error("[certificates] issue failed:", (err as Error).message);
    return null;
  }
}

// ─── Issued list ─────────────────────────────────────────────────────────────

export interface IssuedCertificate {
  id: string;
  issuedAt: string;
  fileUrl: string | null;
  user: { id: string; name: string; email: string; image: string | null };
  course: { id: string; title: string; slug: string };
  template: { id: string; name: string };
}

export interface IssuedQuery {
  q?: string | null;
  page?: number;
  take?: number;
}

export async function getIssuedCertificates(
  query: IssuedQuery = {}
): Promise<{ items: IssuedCertificate[]; total: number; page: number; pages: number }> {
  const take = Math.min(100, Math.max(1, query.take ?? 25));
  const page = Math.max(1, query.page ?? 1);

  try {
    // Search spans two relations, so filter on the relation rather than in JS.
    const where = query.q
      ? {
          OR: [
            { user: { name: { contains: query.q, mode: "insensitive" as const } } },
            { user: { email: { contains: query.q, mode: "insensitive" as const } } },
            { course: { title: { contains: query.q, mode: "insensitive" as const } } },
          ],
        }
      : {};

    const [rows, total] = await Promise.all([
      db.certificate.findMany({
        where,
        orderBy: { issuedAt: "desc" },
        skip: (page - 1) * take,
        take,
        include: {
          user: { select: { id: true, name: true, email: true, image: true } },
          course: { select: { id: true, title: true, slug: true } },
          template: { select: { id: true, name: true } },
        },
      }),
      db.certificate.count({ where }),
    ]);

    return {
      items: rows.map(serializeCertificate),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / take)),
    };
  } catch {
    return { items: [], total: 0, page: 1, pages: 1 };
  }
}

type CertificateWithRelations = {
  id: string;
  issuedAt: Date;
  fileUrl: string | null;
  user: { id: string; name: string | null; email: string; image: string | null };
  course: { id: string; title: string; slug: string };
  template: { id: string; name: string };
};

function serializeCertificate(c: CertificateWithRelations): IssuedCertificate {
  return {
    id: c.id,
    issuedAt: c.issuedAt.toISOString(),
    fileUrl: c.fileUrl,
    user: { id: c.user.id, name: c.user.name ?? "Member", email: c.user.email, image: c.user.image },
    course: c.course,
    template: c.template,
  };
}

/** A learner's own certificates, newest first. */
export async function getMyCertificates(userId: string): Promise<IssuedCertificate[]> {
  try {
    const rows = await db.certificate.findMany({
      where: { userId },
      orderBy: { issuedAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true, image: true } },
        course: { select: { id: true, title: true, slug: true } },
        template: { select: { id: true, name: true } },
      },
    });
    return rows.map(serializeCertificate);
  } catch {
    return [];
  }
}

export interface CertificateDetail extends IssuedCertificate {
  html: string;
}

/** One certificate, readable by its owner or by staff. Returns null otherwise. */
export async function getCertificateFor(
  certificateId: string,
  viewer: { id: string; role?: string }
): Promise<CertificateDetail | null> {
  try {
    const cert = await db.certificate.findUnique({
      where: { id: certificateId },
      include: {
        user: { select: { id: true, name: true, email: true, image: true } },
        course: { select: { id: true, title: true, slug: true } },
        template: true,
      },
    });
    if (!cert) return null;

    const staff = viewer.role === "ADMIN" || viewer.role === "INSTRUCTOR";
    if (cert.userId !== viewer.id && !staff) return null;

    const serialized = serializeCertificate({
      ...cert,
      template: { id: cert.template.id, name: cert.template.name },
    });
    return { ...serialized, html: renderCertificateHtml(cert.template.htmlBody, serialized) };
  } catch {
    return null;
  }
}

// ─── Rendering ───────────────────────────────────────────────────────────────

export function formatIssuedDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
}

/** Human-facing serial derived from the id — stable, no extra column. */
export function certificateSerial(id: string): string {
  return `CERT-${id.slice(-8).toUpperCase()}`;
}

/**
 * Substitutes the documented placeholders into a template body. Values are
 * escaped: template HTML is authored by staff, but the learner's name is not.
 */
export function renderCertificateHtml(htmlBody: string, cert: IssuedCertificate): string {
  const values: Record<string, string> = {
    "{{studentName}}": escapeHtml(cert.user.name),
    "{{courseTitle}}": escapeHtml(cert.course.title),
    "{{issuedAt}}": escapeHtml(formatIssuedDate(cert.issuedAt)),
    "{{certificateId}}": escapeHtml(certificateSerial(cert.id)),
  };
  return Object.entries(values).reduce(
    (html, [token, value]) => html.split(token).join(value),
    htmlBody
  );
}
