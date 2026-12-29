import { NextResponse } from "next/server";
import { markPaymentFailed, markPaymentSucceeded } from "@/lib/payments";
import { confirmRegistrationByOrder } from "@/lib/webinar-registration";
import {
  fetchPayment,
  isRazorpayConfigured,
  isRazorpayWebhookConfigured,
  verifyWebhookSignature,
} from "@/lib/razorpay";

// Signature verification needs the byte-exact body, so this route reads the raw
// text and must run on Node (not the edge runtime).
export const runtime = "nodejs";

/* Razorpay webhook — the authoritative confirmation for everything sold here:
 * workshop seats, memberships and course purchases.
 *
 * Point it at /api/webhooks/razorpay in the Razorpay dashboard and subscribe to
 * `payment.captured`, `order.paid` and `payment.failed`. The browser handbacks
 * (/api/webinars/[slug]/confirm and /api/checkout/confirm) are the fast path;
 * this is what makes a purchase real when someone pays and immediately closes
 * the tab.
 *
 * One order id means one of two things, so both are tried: a workshop
 * registration, then a Payment row. Razorpay retries on any non-2xx, so a
 * duplicate delivery must be harmless — each path only acts on its own
 * pending → granted transition. */

interface RazorpayPaymentEntity {
  id?: string;
  order_id?: string | null;
  status?: string;
}

export async function POST(req: Request) {
  if (!isRazorpayConfigured() || !isRazorpayWebhookConfigured()) {
    // Never trust an unsigned payload: refuse rather than process it.
    return NextResponse.json({ error: "Razorpay webhooks aren't configured." }, { status: 503 });
  }

  const signature = req.headers.get("x-razorpay-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing x-razorpay-signature header." }, { status: 400 });
  }

  const raw = await req.text();
  if (!verifyWebhookSignature(raw, signature)) {
    console.error("[razorpay-webhook] signature verification failed");
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  let event: { event?: string; payload?: { payment?: { entity?: RazorpayPaymentEntity } } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const entity = event.payload?.payment?.entity;

  try {
    switch (event.event) {
      case "payment.captured":
      case "order.paid": {
        const paymentId = entity?.id ?? null;
        let orderId = entity?.order_id ?? null;

        // A payload without the order id is still workable: ask Razorpay.
        if (!orderId && paymentId) {
          orderId = (await fetchPayment(paymentId))?.order_id ?? null;
        }
        if (!orderId) {
          console.warn("[razorpay-webhook] event carried no order id");
          break;
        }

        // A workshop seat…
        const seat = await confirmRegistrationByOrder(orderId, paymentId);
        if (seat.status !== "unknown-order") break;

        // …or a membership / course purchase.
        const purchase = await markPaymentSucceeded(orderId, paymentId);
        if (purchase.status === "unknown-order") {
          console.warn(`[razorpay-webhook] no registration or payment for order ${orderId}`);
        }
        break;
      }
      case "payment.failed": {
        // A workshop seat stays PENDING and the lead stays in the funnel; there
        // is nothing to undo, because nothing was granted. A membership or
        // course order is marked FAILED so the books say what happened.
        const orderId = entity?.order_id ?? null;
        console.log(`[razorpay-webhook] payment failed for order ${orderId ?? "?"}`);
        if (orderId) await markPaymentFailed(orderId, "FAILED");
        break;
      }
      default:
        // Unknown types are acknowledged, not errors — Razorpay retries non-2xx.
        break;
    }
  } catch (err) {
    console.error("[razorpay-webhook] handler failed:", (err as Error).message);
    return NextResponse.json({ error: "Handler failed." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
