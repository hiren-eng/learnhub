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

interface EnrollButtonProps {
  courseId: string;
  isFree: boolean;
  enrolled: boolean;
  firstLessonId: string | null;
  resumeHref?: string;
  firstFreeLessonId?: string | null;
  price?: number;
}

export function EnrollButton({
  courseId,
  isFree,
  enrolled,
  firstLessonId,
  resumeHref,
  firstFreeLessonId = null,
  price = 0,
}: EnrollButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (enrolled) {
    return (
      <Button
        variant="primary"
        size="lg"
        className={styles.enrollBtn}
        onClick={() =>
          router.push(
            resumeHref ??
              (firstLessonId ? `/learn/${courseId}/${firstLessonId}` : "/my-learning")
          )
        }
      >
        Continue learning
      </Button>
    );
  }

  if (isFree) {
    const enroll = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/enroll", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ courseId }),
        });
        if (res.status === 401) {
          router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`);
          return;
        }
        const data = await res.json();
        if (res.ok && data.redirectTo) {
          router.push(data.redirectTo);
          return;
        }
        setError(data.error ?? "Something went wrong. Please try again.");
        setLoading(false);
      } catch {
        setError("Something went wrong. Please try again.");
        setLoading(false);
      }
    };

    return (
      <div className={styles.enrollStack}>
        <Button
          variant="primary"
          size="lg"
          className={styles.enrollBtn}
          onClick={enroll}
          disabled={loading}
        >
          {loading ? "Enrolling…" : "Enroll for free"}
        </Button>
        {error && <p className={styles.enrollError}>{error}</p>}
      </div>
    );
  }

  // Paid course: open Razorpay in place. The enrolment is granted server-side
  // once the signed result is verified — or by the webhook if the tab closes
  // first. When Razorpay isn't configured the API answers 503 and we say so
  // plainly rather than pretending the button is broken.
  const confirm = async (result: RazorpayResult) => {
    try {
      const res = await fetch("/api/checkout/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        // Straight into the first lesson of the course they just bought.
        router.push(data.redirectTo ?? "/my-learning");
        return;
      }
      // The money may already have left their account, and the webhook grants
      // the enrolment regardless — don't imply the payment failed.
      setError(
        data.error ??
          "We couldn't confirm the payment here. If it left your account, the course is being unlocked — refresh in a moment."
      );
    } catch {
      setError(
        "Payment went through but we couldn't reach the server. The course unlocks shortly."
      );
    } finally {
      setLoading(false);
    }
  };

  const buy = async () => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId }),
      });

      if (res.status === 401) {
        router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`);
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

      if (res.status === 409) {
        // Already enrolled — refresh so the button becomes "Continue learning".
        router.refresh();
        return;
      }

      if (res.status === 503) {
        setNotice(data.error ?? "Payments aren't switched on yet.");
      } else {
        setError(data.error ?? "Couldn't start checkout. Please try again.");
      }
      setLoading(false);
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
      setLoading(false);
    }
  };

  return (
    <div className={styles.enrollStack}>
      <Button
        variant="primary"
        size="lg"
        className={styles.enrollBtn}
        onClick={buy}
        disabled={loading}
      >
        {loading ? "Starting checkout…" : `Buy for ${formatCurrency(price)}`}
      </Button>
      {notice && <p className={styles.enrollNotice}>{notice}</p>}
      {error && <p className={styles.enrollError}>{error}</p>}
      {firstFreeLessonId && (
        <Button
          variant="outline"
          size="lg"
          className={styles.enrollBtn}
          onClick={() => router.push(`/learn/${courseId}/${firstFreeLessonId}`)}
        >
          Watch free preview
        </Button>
      )}
    </div>
  );
}
