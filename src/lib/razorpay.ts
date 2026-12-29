import { createHmac, timingSafeEqual } from "node:crypto";

/* Razorpay — the one gateway for everything sold here: memberships, paid
 * courses and paid workshops.
 *
 * Talked to over its REST API rather than the SDK: two endpoints and two HMAC
 * checks is less surface than a dependency, and it keeps the server bundle
 * small. Every caller asks isRazorpayConfigured() first and surfaces an honest
 * message instead of letting a request throw.
 *
 * Money is handled in paise everywhere below. Rupees only ever appear at the
 * edges (the UI, the stored `amount`), because floating-point rupees are how
 * you end up charging ₹2999.9999.
 */

const API = "https://api.razorpay.com/v1";

function readKey(name: string): string {
  return (process.env[name] ?? "").trim().replace(/^["']|["']$/g, "");
}

function isPlaceholder(value: string): boolean {
  return !value || /placeholder|xxxx|changeme|your[-_]?key/i.test(value);
}

export function isRazorpayConfigured(): boolean {
  const id = readKey("RAZORPAY_KEY_ID");
  const secret = readKey("RAZORPAY_KEY_SECRET");
  return id.startsWith("rzp_") && !isPlaceholder(id) && !isPlaceholder(secret);
}

export function isRazorpayWebhookConfigured(): boolean {
  return !isPlaceholder(readKey("RAZORPAY_WEBHOOK_SECRET"));
}

/** The publishable half of the pair — safe to hand to the browser. */
export function getRazorpayKeyId(): string {
  return readKey("RAZORPAY_KEY_ID");
}

/** Copy shown to buyers when payments haven't been switched on yet. */
export const RAZORPAY_UNCONFIGURED_MESSAGE =
  "Payments aren't switched on yet. Write to us and we'll sort it out with you directly.";

function authHeader(): string {
  const pair = `${readKey("RAZORPAY_KEY_ID")}:${readKey("RAZORPAY_KEY_SECRET")}`;
  return `Basic ${Buffer.from(pair).toString("base64")}`;
}

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  status: string;
}

/**
 * Creates an order. `amountInRupees` is what the page quoted; Razorpay is told
 * paise. `receipt` is our own reference (max 40 chars) and `notes` come back on
 * the webhook, which is how a payment finds its registration again.
 */
export async function createOrder(input: {
  amountInRupees: number;
  currency?: string;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrder> {
  if (!isRazorpayConfigured()) throw new Error("RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not configured.");

  const res = await fetch(`${API}/orders`, {
    method: "POST",
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: Math.round(input.amountInRupees * 100),
      currency: input.currency ?? "INR",
      receipt: input.receipt.slice(0, 40),
      notes: input.notes ?? {},
      payment_capture: 1,
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Razorpay order failed (${res.status}): ${detail.slice(0, 200)}`);
  }
  return (await res.json()) as RazorpayOrder;
}

/** Reads a payment back from Razorpay — the webhook's claims are verified against this. */
export async function fetchPayment(paymentId: string): Promise<{
  id: string;
  order_id: string | null;
  status: string;
  amount: number;
  currency: string;
} | null> {
  if (!isRazorpayConfigured()) return null;
  const res = await fetch(`${API}/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: authHeader() },
  });
  if (!res.ok) return null;
  return (await res.json()) as { id: string; order_id: string | null; status: string; amount: number; currency: string };
}

function safeEqualHex(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  // timingSafeEqual throws on a length mismatch, which is itself an answer.
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/**
 * Checkout handback: Razorpay signs `order_id|payment_id` with the key secret.
 * Proves the browser isn't inventing a successful payment.
 */
export function verifyCheckoutSignature(input: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  if (!isRazorpayConfigured()) return false;
  const expected = createHmac("sha256", readKey("RAZORPAY_KEY_SECRET"))
    .update(`${input.orderId}|${input.paymentId}`)
    .digest("hex");
  return safeEqualHex(expected, input.signature);
}

/** Webhook: the whole raw body is signed with the webhook secret, not the key secret. */
export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  if (!isRazorpayWebhookConfigured()) return false;
  const expected = createHmac("sha256", readKey("RAZORPAY_WEBHOOK_SECRET")).update(rawBody).digest("hex");
  return safeEqualHex(expected, signature);
}
