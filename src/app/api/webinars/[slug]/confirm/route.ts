import { NextResponse } from "next/server";
import { z } from "zod";
import { confirmRegistrationByOrder } from "@/lib/webinar-registration";
import { verifyCheckoutSignature } from "@/lib/razorpay";

export const runtime = "nodejs";

/* The browser's handback after Razorpay Checkout closes.
 *
 * Nothing here is trusted: the signature over `order_id|payment_id` is what
 * proves a payment happened, and it can only be produced with the key secret.
 * An unsigned or mis-signed call confirms nothing.
 *
 * This is the fast path, not the source of truth — the webhook confirms the
 * same seat if the buyer closes the tab before the redirect. Both are
 * idempotent, so whichever lands first wins and the other is a no-op. */

const schema = z.object({
  razorpay_order_id: z.string().trim().min(1),
  razorpay_payment_id: z.string().trim().min(1),
  razorpay_signature: z.string().trim().min(1),
});

export async function POST(req: Request) {
  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid payment response." }, { status: 400 });
  }

  const valid = verifyCheckoutSignature({
    orderId: body.razorpay_order_id,
    paymentId: body.razorpay_payment_id,
    signature: body.razorpay_signature,
  });
  if (!valid) {
    console.warn(`[webinar-confirm] bad signature for order ${body.razorpay_order_id}`);
    return NextResponse.json({ error: "We couldn't verify that payment." }, { status: 400 });
  }

  const result = await confirmRegistrationByOrder(body.razorpay_order_id, body.razorpay_payment_id);
  if (result.status === "unknown-order") {
    return NextResponse.json({ error: "We couldn't find that booking." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, confirmed: true });
}
