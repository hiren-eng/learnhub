"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import {
  CHECKOUT_LOAD_ERROR,
  openRazorpayCheckout,
  type PayHandoff,
  type RazorpayResult,
} from "@/lib/razorpay-client";
import { formatCurrency } from "@/lib/utils";
import styles from "./page.module.css";

/* The only interactive thing on the page, and the only way off it.
 *
 * Registration is required even for a free session — this is the lead capture,
 * not an RSVP — so email and phone are both collected here rather than after a
 * redirect that half the traffic would abandon.
 *
 * A paid session takes the same three fields, then opens Razorpay in place. The
 * lead is already saved by the time the payment sheet appears, so abandoning it
 * loses the seat, not the contact. */

interface Props {
  slug: string;
  /** ?src= passed through from the ad, recorded with the lead. */
  source: string | null;
  isFree: boolean;
  /** Rupees. Only used for the button label on a paid session. */
  price: number;
}

export function RegisterForm({ slug, source, isFree, price }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<"new" | "already" | null>(null);

  const confirmPayment = async (result: RazorpayResult) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/webinars/${encodeURIComponent(slug)}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setDone("new");
        return;
      }
      // The money may well have left their account — the webhook will confirm
      // the seat regardless, so say that rather than implying it failed.
      setError(
        data.error ??
          "We couldn't confirm the payment here. If it left your account, your seat is safe — check your email."
      );
    } catch {
      setError(
        "Payment went through but we couldn't reach the server. Your seat is confirmed by email shortly."
      );
    } finally {
      setBusy(false);
    }
  };

  const openCheckout = async (pay: PayHandoff) => {
    try {
      await openRazorpayCheckout(pay, {
        onSuccess: (result) => void confirmPayment(result),
        onDismiss: () => {
          setBusy(false);
          setError("Payment wasn't completed — your details are saved, so you can pay when ready.");
        },
      });
    } catch {
      setError(CHECKOUT_LOAD_ERROR);
      setBusy(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/webinars/${encodeURIComponent(slug)}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, source }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.ok) {
        if (data.pay) {
          await openCheckout(data.pay as PayHandoff);
          return; // busy stays on until the sheet resolves one way or the other
        }
        setDone(data.alreadyRegistered ? "already" : "new");
        setBusy(false);
        return;
      }
      setError(data.error ?? "Something went wrong. Please try again.");
      setBusy(false);
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className={styles.confirmed} role="status">
        <Check className={styles.confirmedIcon} />
        <h2 className={styles.confirmedTitle}>
          {done === "already" ? "You're already on the list" : "You're registered"}
        </h2>
        <p className={styles.confirmedBody}>
          We&apos;ve sent the details to <strong>{email}</strong>. The joining link
          goes out to the same address shortly before we start.
        </p>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <h2 className={styles.formTitle}>
        {isFree ? "Save your seat — free" : "Save your seat"}
      </h2>

      <div className={styles.field}>
        <Label htmlFor="wr-name">Your name</Label>
        <Input
          id="wr-name"
          name="name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          disabled={busy}
        />
      </div>

      <div className={styles.field}>
        <Label htmlFor="wr-email">Email</Label>
        <Input
          id="wr-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={busy}
        />
      </div>

      <div className={styles.field}>
        <Label htmlFor="wr-phone">Phone</Label>
        <Input
          id="wr-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
          disabled={busy}
        />
        <p className={styles.hint}>We send the joining link and the reminder here.</p>
      </div>

      {error && <p className={styles.error}>{error}</p>}

      <Button type="submit" variant="primary" size="lg" className={styles.submit} disabled={busy}>
        {busy && <Loader2 className={styles.spin} />}
        {busy ? "Registering…" : isFree ? "Register" : `Pay ${formatCurrency(price)} and register`}
      </Button>
    </form>
  );
}
