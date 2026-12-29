"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Wordmark } from "@/components/brand/Wordmark";
import styles from "../auth.module.css";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) setError(data.error || "Something went wrong.");
    else {
      // Carry the caller's destination through sign-in — someone who came from
      // "Join for ₹8,000" should land back on /pricing, not on a dead end.
      // Read from location rather than useSearchParams so this page can stay
      // statically rendered without a Suspense boundary.
      const callbackUrl = new URLSearchParams(window.location.search).get("callbackUrl");
      const next = callbackUrl && callbackUrl.startsWith("/") ? callbackUrl : null;
      router.push(
        next ? `/login?registered=1&callbackUrl=${encodeURIComponent(next)}` : "/login?registered=1"
      );
    }
  }

  return (
    <div className={styles.screen}>
      <div className={styles.card}>
        <Link href="/" className={styles.logo} aria-label="hirenspeaks — home">
          <Wordmark height={24} />
        </Link>
        <h1 className={styles.heading}>Create an account</h1>
        <p className={styles.subheading}>Start your learning journey today</p>

        <form onSubmit={handleSubmit} className={styles.form}>
          {error && <div className={styles.error}>{error}</div>}
          <div className={styles.field}>
            <Label htmlFor="name">Full Name</Label>
            <Input id="name" placeholder="John Doe" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className={styles.field}>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className={styles.field}>
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" placeholder="Min. 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required />
          </div>
          <Button type="submit" variant="primary" size="md" disabled={loading} style={{ width: "100%" }}>
            {loading && <span className={styles.spinner} />} Create Account
          </Button>
        </form>

        <p className={styles.footer}>
          Already have an account?{" "}
          <Link href="/login" className={styles.footerLink}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
