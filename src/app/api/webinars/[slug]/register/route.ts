import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  RAZORPAY_UNCONFIGURED_MESSAGE,
  createOrder,
  getRazorpayKeyId,
  isRazorpayConfigured,
} from "@/lib/razorpay";
import { BRAND } from "@/lib/site-content";
import { sendRegistrationEmail } from "@/lib/webinar-registration";
import { CURRENCY } from "@/lib/utils";

export const runtime = "nodejs";

/* Workshop registration — the lead-capture point, required even for free
 * sessions (feedback §5). Public on purpose: this is the destination for cold
 * ad traffic, so it must work without an account.
 *
 * Free session  → the seat is confirmed here and now.
 * Paid session  → the lead is recorded as PENDING and a Razorpay order comes
 *                 back for the browser to pay. The seat is only confirmed once
 *                 the money lands (see webinar-registration.ts), so an
 *                 abandoned checkout leaves a lead behind but not a free seat.
 *
 * Idempotent by (webinarId, email): a second submit on a free session is told
 * they're already on the list; on a paid one it reopens the unpaid order rather
 * than refusing someone who is trying to pay. */

const schema = z.object({
  name: z.string().trim().min(2, "Tell us your name.").max(80),
  email: z.string().trim().toLowerCase().email("That email doesn't look right."),
  phone: z.string().trim().min(7, "We need a phone number to send the joining link.").max(24),
  /** ?src= on the landing page URL, so ad spend can be attributed. */
  source: z.string().trim().max(120).optional().nullable(),
});

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await req.json());
  } catch (err) {
    const first = err instanceof z.ZodError ? err.issues[0]?.message : null;
    return NextResponse.json({ error: first ?? "Check the form and try again." }, { status: 400 });
  }

  const webinar = await db.webinar
    .findFirst({
      where: { slug, isPublished: true },
      select: {
        id: true,
        title: true,
        startsAt: true,
        durationMins: true,
        capacity: true,
        registrationsCount: true,
        isFree: true,
        price: true,
      },
    })
    .catch(() => null);
  if (!webinar) return NextResponse.json({ error: "That session isn't open." }, { status: 404 });

  if (webinar.startsAt.getTime() + webinar.durationMins * 60_000 < Date.now()) {
    return NextResponse.json({ error: "This session has already run." }, { status: 409 });
  }

  const isPaid = !webinar.isFree && webinar.price > 0;

  const existing = await db.webinarRegistration
    .findUnique({
      where: { webinarId_email: { webinarId: webinar.id, email: body.email } },
      select: { id: true, status: true, razorpayOrderId: true },
    })
    .catch(() => null);

  // Someone already holding a confirmed seat is told so, free or paid.
  if (existing && existing.status === "CONFIRMED") {
    return NextResponse.json({ ok: true, alreadyRegistered: true });
  }

  // Capacity is checked here rather than only in the UI — the page can be stale
  // by the time someone submits. Pending (unpaid) seats don't count.
  if (webinar.capacity !== null && webinar.registrationsCount >= webinar.capacity) {
    return NextResponse.json({ error: "This session is fully booked." }, { status: 409 });
  }

  const session = await auth();
  const userId = session?.user?.id ?? null;

  // ── Free session: confirmed on the spot ───────────────────────────────────
  if (!isPaid) {
    try {
      await db.webinarRegistration.create({
        data: {
          webinarId: webinar.id,
          userId,
          name: body.name,
          email: body.email,
          phone: body.phone,
          source: body.source || null,
          status: "CONFIRMED",
        },
      });
    } catch {
      // Unique index lost a race with a concurrent submit — the outcome the
      // caller wanted is true either way.
      return NextResponse.json({ ok: true, alreadyRegistered: true });
    }

    await db.webinar
      .update({ where: { id: webinar.id }, data: { registrationsCount: { increment: 1 } } })
      .catch(() => null);

    await sendRegistrationEmail(webinar, { name: body.name, email: body.email });

    return NextResponse.json({ ok: true, alreadyRegistered: false });
  }

  // ── Paid session: record the lead, then hand back an order ────────────────
  // The lead is saved before payment on purpose. Someone who drops out of
  // checkout is still a lead worth following up; they just aren't a seat.
  let registrationId = existing?.id ?? null;
  if (!registrationId) {
    try {
      const created = await db.webinarRegistration.create({
        data: {
          webinarId: webinar.id,
          userId,
          name: body.name,
          email: body.email,
          phone: body.phone,
          source: body.source || null,
          status: "PENDING",
          amount: webinar.price,
          currency: CURRENCY,
        },
        select: { id: true },
      });
      registrationId = created.id;
    } catch {
      const raced = await db.webinarRegistration
        .findUnique({
          where: { webinarId_email: { webinarId: webinar.id, email: body.email } },
          select: { id: true, status: true },
        })
        .catch(() => null);
      if (!raced) {
        return NextResponse.json({ error: "Couldn't start the booking. Please try again." }, { status: 500 });
      }
      if (raced.status === "CONFIRMED") return NextResponse.json({ ok: true, alreadyRegistered: true });
      registrationId = raced.id;
    }
  } else {
    // Returning to an abandoned checkout: refresh the details they just typed.
    await db.webinarRegistration
      .update({
        where: { id: registrationId },
        data: {
          name: body.name,
          phone: body.phone,
          userId,
          source: body.source || null,
          amount: webinar.price,
          currency: CURRENCY,
        },
      })
      .catch(() => null);
  }

  if (!isRazorpayConfigured()) {
    // The lead is safely recorded; be honest that we can't take the money yet.
    return NextResponse.json({ error: RAZORPAY_UNCONFIGURED_MESSAGE }, { status: 503 });
  }

  try {
    const order = await createOrder({
      amountInRupees: webinar.price,
      currency: CURRENCY,
      receipt: `wb_${registrationId}`,
      notes: { registrationId, webinarSlug: slug, email: body.email },
    });

    await db.webinarRegistration.update({
      where: { id: registrationId },
      data: { razorpayOrderId: order.id },
    });

    return NextResponse.json({
      ok: true,
      alreadyRegistered: false,
      pay: {
        orderId: order.id,
        // Paise, as Razorpay Checkout expects.
        amount: order.amount,
        currency: order.currency,
        keyId: getRazorpayKeyId(),
        name: BRAND.name,
        description: webinar.title,
        prefill: { name: body.name, email: body.email, contact: body.phone },
      },
    });
  } catch (err) {
    console.error("[webinar-register] razorpay order failed:", (err as Error).message);
    return NextResponse.json(
      { error: "Couldn't reach the payment gateway. Please try again." },
      { status: 502 }
    );
  }
}
