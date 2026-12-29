import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/api-auth";

export const runtime = "nodejs";

/* Lead export. Registration is the whole point of the workshop funnel, so the
 * list has to be able to leave the platform and reach whatever the team runs
 * follow-up from. CSV, because that's what every CRM and dialler accepts. */

export async function GET(_req: Request, { params }: { params: Promise<{ webinarId: string }> }) {
  const { error } = await requireStaff();
  if (error) return error;

  const { webinarId } = await params;
  const webinar = await db.webinar.findUnique({
    where: { id: webinarId },
    select: { slug: true, title: true },
  });
  if (!webinar) return NextResponse.json({ error: "Session not found." }, { status: 404 });

  const rows = await db.webinarRegistration.findMany({
    where: { webinarId },
    orderBy: { createdAt: "asc" },
    select: {
      name: true,
      email: true,
      phone: true,
      source: true,
      createdAt: true,
      status: true,
      amount: true,
      paidAt: true,
    },
  });

  // Paid sessions leave unpaid leads in the list on purpose — someone who
  // dropped out of checkout is worth a follow-up call, so the export says which
  // is which rather than hiding them.
  const header = ["name", "email", "phone", "source", "registered_at", "status", "amount", "paid_at"];
  const body = rows.map((r) =>
    [
      r.name,
      r.email,
      r.phone ?? "",
      r.source ?? "",
      r.createdAt.toISOString(),
      r.status === "CONFIRMED" ? "confirmed" : "unpaid",
      r.amount === null || r.amount === undefined ? "" : String(r.amount),
      r.paidAt ? r.paidAt.toISOString() : "",
    ]
      .map(csvCell)
      .join(",")
  );
  const csv = [header.join(","), ...body].join("\r\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${webinar.slug}-registrations.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

/**
 * Quotes every field and neutralises leading =, +, - and @ — a name typed into
 * a public form must not become a formula when the export is opened in Excel.
 */
function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}
