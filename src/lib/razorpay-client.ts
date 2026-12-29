"use client";

/* Opening Razorpay Checkout from the browser.
 *
 * Three buttons need this — a workshop seat, a membership and a paid course —
 * and they all hand over the same `pay` object the server built, so the script
 * is loaded once, on demand, and never on a page that sells nothing.
 *
 * The result Razorpay hands back is *not* proof of payment on its own. Every
 * caller posts it to a confirm endpoint, which checks the signature server-side
 * before anything is granted. */

/** Built by the server; passed through to Razorpay untouched. */
export interface PayHandoff {
  orderId: string;
  /** Paise — Razorpay Checkout's unit. */
  amount: number;
  currency: string;
  keyId: string;
  name: string;
  description: string;
  prefill: { name: string; email: string; contact: string };
}

export interface RazorpayResult {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayOptions {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill: { name: string; email: string; contact: string };
  theme?: { color?: string };
  handler: (response: RazorpayResult) => void;
  modal?: { ondismiss?: () => void };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

const CHECKOUT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

/** Loads Razorpay's checkout script once, on demand. */
export function loadCheckout(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.Razorpay) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${CHECKOUT_SRC}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("checkout.js failed")));
      return;
    }
    const script = document.createElement("script");
    script.src = CHECKOUT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("checkout.js failed"));
    document.body.appendChild(script);
  });
}

export const CHECKOUT_LOAD_ERROR =
  "Couldn't load the payment window. Check your connection and try again.";

/**
 * Opens the payment sheet. `onSuccess` receives Razorpay's signed result, which
 * the caller must send to its confirm endpoint; `onDismiss` fires when someone
 * closes the sheet without paying. Rejects only if the script can't load.
 */
export async function openRazorpayCheckout(
  pay: PayHandoff,
  handlers: { onSuccess: (result: RazorpayResult) => void; onDismiss?: () => void }
): Promise<void> {
  await loadCheckout();
  if (!window.Razorpay) throw new Error("checkout.js failed");

  new window.Razorpay({
    key: pay.keyId,
    order_id: pay.orderId,
    amount: pay.amount,
    currency: pay.currency,
    name: pay.name,
    description: pay.description,
    prefill: pay.prefill,
    handler: handlers.onSuccess,
    modal: { ondismiss: handlers.onDismiss },
  }).open();
}
