"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Wordmark } from "@/components/brand/Wordmark";
import styles from "../auth.module.css";

function ResetPasswordForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm]   = useState("");
  const [loading, setLoading]   = useState(false);
  const [done, setDone]         = useState(false);
  const [error, setError]       = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true); setError("");
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) setError(data.error || "Something went wrong.");
    else setDone(true);
  }

  if (!token) {
    return (
      <>
        <h1 className={styles.heading}>Invalid reset link</h1>
        <p className={styles.subheading}>
          This link is missing its token. Request a new one from the forgot-password page.
        </p>
        <p className={styles.footer}>
          <Link href="/forgot-password" className={styles.footerLink}>Request new link</Link>
        </p>
      </>
    );
  }

  if (done) {
    return (
      <>
        <h1 className={styles.heading}>
          <CheckCircle2 size={20} style={{ verticalAlign: "-3px", marginRight: 8, color: "var(--color-success)" }} />
          Password updated
        </h1>
        <p className={styles.subheading}>Your password has been reset. You can sign in now.</p>
        <p className={styles.footer}>
          <Link href="/login" className={styles.footerLink}>Go to sign in</Link>
        </p>
      </>
    );
  }

  return (
    <>
      <h1 className={styles.heading}>Set a new password</h1>
      <p className={styles.subheading}>Choose a strong password of at least 8 characters.</p>

      <form onSubmit={handleSubmit} className={styles.form}>
        {error && <div className={styles.error}>{error}</div>}
        <div className={styles.field}>
          <Label htmlFor="password">New password</Label>
          <Input id="password" type="password" placeholder="Min. 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required />
        </div>
        <div className={styles.field}>
          <Label htmlFor="confirm">Confirm password</Label>
          <Input id="confirm" type="password" placeholder="Repeat new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} minLength={8} required />
        </div>
        <Button type="submit" variant="primary" size="md" disabled={loading} style={{ width: "100%" }}>
          {loading && <span className={styles.spinner} />} Reset password
        </Button>
      </form>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className={styles.screen}>
      <div className={styles.card}>
        <Link href="/" className={styles.logo} aria-label="hirenspeaks — home">
          <Wordmark height={24} />
        </Link>
        <Suspense fallback={null}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
