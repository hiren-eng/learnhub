import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/api-auth";
import { destinationFor, markPaymentSucceeded } from "@/lib/payments";
import { verifyCheckoutSignature } from "@/lib/razorpay";

export const runtime = "nodejs";

/* The browser's handback after Razorpay Checkout closes on a membership or a
 * course purchase.
 *
 * Nothing here is trusted: the signature over `order_id|payment_id` is what
 * proves a payment happened, and it can only be produced with the key secret.
 * The webhook confirms the same order if the buyer closes the tab; both are
 * idempotent, so whichever lands first grants access and the other is a no-op.
 *
 * Where the buyer lands next is derived from the payment row, never from the
 * request — a forged body can't send someone into a course they didn't buy. */

const schema = z.object({
  razorpay_order_id: z.string().trim().min(1),
  razorpay_payment_id: z.string().trim().min(1),
  razorpay_signature: z.string().trim().min(1),
});

export async function POST(req: Request) {
  const { session, error } = await requireUser();
  if (error) return error;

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
    console.warn(`[checkout-confirm] bad signature for order ${body.razorpay_order_id}`);
    return NextResponse.json({ error: "We couldn't verify that payment." }, { status: 400 });
  }

  const result = await markPaymentSucceeded(body.razorpay_order_id, body.razorpay_payment_id);
  if (result.status === "unknown-order") {
    return NextResponse.json({ error: "We couldn't find that order." }, { status: 404 });
  }

  // The order belongs to whoever opened it. Someone else's signed result must
  // not grant access to the account that happens to be signed in here.
  if (result.userId && result.userId !== session.user.id) {
    return NextResponse.json({ error: "That order belongs to another account." }, { status: 403 });
  }

  return NextResponse.json({ ok: true, redirectTo: await destinationFor(result) });
}
