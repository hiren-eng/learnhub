"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import {
  CHECKOUT_LOAD_ERROR,
  openRazorpayCheckout,
  type PayHandoff,
  type RazorpayResult,
} from "@/lib/razorpay-client";
import { formatCurrency } from "@/lib/utils";
import styles from "./page.module.css";

/* Starts a membership checkout. Guests are sent to register first with a
 * callback back here, so the plan they picked isn't lost in the round trip.
 *
 * The payment sheet opens in place — no hosted redirect — and access is granted
 * server-side once the signed result is verified. If someone closes the tab
 * before that handback, the Razorpay webhook grants the membership anyway.
 *
 * `planId` is null when /pricing is rendering the config fallback (no plan rows
 * in the database yet) — the button still explains itself rather than failing
 * silently on click. */

interface Props {
  planId: string | null;
  planName: string;
  price: number;
}

export function JoinButton({ planId, planName, price }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const confirm = async (result: RazorpayResult) => {
    try {
      const res = await fetch("/api/checkout/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        router.push(data.redirectTo ?? "/community?joined=1");
        return;
      }
      // The money may already have left their account, and the webhook will
      // grant the membership regardless — don't imply the payment failed.
      setError(
        data.error ??
          "We couldn't confirm the payment here. If it left your account, your membership is being activated — check your email."
      );
    } catch {
      setError(
        "Payment went through but we couldn't reach the server. Your membership will be active shortly."
      );
    } finally {
      setLoading(false);
    }
  };

  const start = async () => {
    if (!planId) {
      setError("This plan isn't open for sign-up yet. Write to us and we'll set you up.");
      return;
    }
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      if (res.status === 401) {
        router.push(`/register?callbackUrl=${encodeURIComponent("/pricing")}`);
        return;
      }
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.pay) {
        try {
          await openRazorpayCheckout(data.pay as PayHandoff, {
            onSuccess: (result) => void confirm(result),
            onDismiss: () => {
              setLoading(false);
              setNotice("Payment wasn't completed. Nothing has been charged.");
            },
          });
        } catch {
          setError(CHECKOUT_LOAD_ERROR);
          setLoading(false);
        }
        return;
      }

      if (res.status === 503) {
        setNotice(data.error ?? "Payments aren't switched on yet.");
      } else {
        setError(data.error ?? "Couldn't start checkout. Please try again.");
      }
      setLoading(false);
    } catch {
      setError("Couldn't start checkout. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className={styles.joinBlock}>
      <Button
        variant="primary"
        size="lg"
        className={styles.joinBtn}
        onClick={start}
        disabled={loading}
      >
        {loading ? "Starting checkout…" : `Join for ${formatCurrency(price)}`}
      </Button>
      <span className={styles.joinNote}>{planName} of access</span>
      {notice && <p className={styles.joinNote}>{notice}</p>}
      {error && <p className={styles.joinError}>{error}</p>}
    </div>
  );
}
