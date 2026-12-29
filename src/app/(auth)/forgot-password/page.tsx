"use client";
import { useState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Wordmark } from "@/components/brand/Wordmark";
import styles from "../auth.module.css";

export default function ForgotPasswordPage() {
  const [email, setEmail]     = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent]       = useState(false);
  const [error, setError]     = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setLoading(false);
    if (!res.ok) setError("Something went wrong. Please try again.");
    else setSent(true);
  }

  return (
    <div className={styles.screen}>
      <div className={styles.card}>
        <Link href="/" className={styles.logo} aria-label="hirenspeaks — home">
          <Wordmark height={24} />
        </Link>

        {sent ? (
          <>
            <h1 className={styles.heading}>
              <MailCheck size={20} style={{ verticalAlign: "-3px", marginRight: 8, color: "var(--color-success)" }} />
              Check your email
            </h1>
            <p className={styles.subheading}>
              If an account exists for <strong>{email}</strong>, we&apos;ve sent a password
              reset link. The link expires in 1 hour.
            </p>
            <p className={styles.footer}>
              <Link href="/login" className={styles.footerLink}>Back to sign in</Link>
            </p>
          </>
        ) : (
          <>
            <h1 className={styles.heading}>Forgot your password?</h1>
            <p className={styles.subheading}>
              Enter your email and we&apos;ll send you a link to reset it.
            </p>

            <form onSubmit={handleSubmit} className={styles.form}>
              {error && <div className={styles.error}>{error}</div>}
              <div className={styles.field}>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <Button type="submit" variant="primary" size="md" disabled={loading} style={{ width: "100%" }}>
                {loading && <span className={styles.spinner} />} Send reset link
              </Button>
            </form>

            <p className={styles.footer}>
              Remembered it?{" "}
              <Link href="/login" className={styles.footerLink}>Sign in</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
