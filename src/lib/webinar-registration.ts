import { db } from "@/lib/db";
import { sendEmail } from "@/lib/mailer";
import { BRAND } from "@/lib/site-content";
import { formatSessionDate, formatSessionTime } from "@/lib/webinar-types";

/* Confirming a seat, shared by the two things that can confirm one:
 *
 *   · the browser handing back a signed Razorpay result (fast, but a closed tab
 *     loses it), and
 *   · the Razorpay webhook (slower, but authoritative — it arrives whether or
 *     not the buyer waited for the redirect).
 *
 * Both call confirmRegistrationByOrder, which is idempotent: the seat count is
 * incremented and the email sent exactly once, on the PENDING → CONFIRMED
 * transition, no matter which arrives first or how often either repeats.
 */

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Best-effort — a mail failure must never lose a lead we've already recorded. */
export async function sendRegistrationEmail(
  webinar: { title: string; startsAt: Date },
  lead: { name: string; email: string },
  paid = false
): Promise<void> {
  const when = `${formatSessionDate(webinar.startsAt.toISOString())} at ${formatSessionTime(
    webinar.startsAt.toISOString()
  )}`;
  await sendEmail({
    to: lead.email,
    subject: `You're registered: ${webinar.title}`,
    html: `<p>Hi ${escapeHtml(lead.name)},</p>
<p>You're on the list for <strong>${escapeHtml(webinar.title)}</strong>, ${escapeHtml(when)}.</p>
${paid ? "<p>Your payment went through — nothing else to do.</p>" : ""}
<p>We'll send the joining link to this address before we start.</p>
<p>— ${escapeHtml(BRAND.name)}</p>`,
  });
}

export type ConfirmResult =
  | { status: "confirmed"; webinarSlug: string }
  | { status: "already-confirmed"; webinarSlug: string }
  | { status: "unknown-order" };

/**
 * Marks the seat behind a Razorpay order paid. Call it as often as you like —
 * only the first call that finds a PENDING row counts the seat and mails out.
 */
export async function confirmRegistrationByOrder(
  razorpayOrderId: string,
  razorpayPaymentId: string | null
): Promise<ConfirmResult> {
  const registration = await db.webinarRegistration.findFirst({
    where: { razorpayOrderId },
    select: {
      id: true,
      name: true,
      email: true,
      status: true,
      webinar: { select: { id: true, slug: true, title: true, startsAt: true } },
    },
  });
  if (!registration) return { status: "unknown-order" };

  if (registration.status === "CONFIRMED") {
    // Backfill the payment id if the webhook knows it and the handback didn't.
    if (razorpayPaymentId) {
      await db.webinarRegistration
        .updateMany({
          where: { id: registration.id, razorpayPaymentId: null },
          data: { razorpayPaymentId },
        })
        .catch(() => null);
    }
    return { status: "already-confirmed", webinarSlug: registration.webinar.slug };
  }

  // The guard in the where-clause is what makes this safe under a race: two
  // concurrent confirmations both update, but only one matches a PENDING row.
  const claimed = await db.webinarRegistration.updateMany({
    where: { id: registration.id, status: "PENDING" },
    data: {
      status: "CONFIRMED",
      paidAt: new Date(),
      ...(razorpayPaymentId ? { razorpayPaymentId } : {}),
    },
  });

  if (claimed.count === 0) {
    return { status: "already-confirmed", webinarSlug: registration.webinar.slug };
  }

  // A confirmed seat is a taken seat. Pending ones never count, so an abandoned
  // checkout can't hold capacity hostage.
  await db.webinar
    .update({ where: { id: registration.webinar.id }, data: { registrationsCount: { increment: 1 } } })
    .catch(() => null);

  await sendRegistrationEmail(
    { title: registration.webinar.title, startsAt: registration.webinar.startsAt },
    { name: registration.name, email: registration.email },
    true
  );

  return { status: "confirmed", webinarSlug: registration.webinar.slug };
}
