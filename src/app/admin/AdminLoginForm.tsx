"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn, signOut, getSession } from "next-auth/react";
import { AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import styles from "./page.module.css";

const PANEL_HOME = "/admin/dashboard";

function messageFor(code: string | null): string | null {
  if (!code) return null;
  if (code === "forbidden") return "That account doesn't have creator access. Sign in with a staff account, or go to the member entrance.";
  return "Sign-in failed. Check your details and try again.";
}

export function AdminLoginForm() {
  const router = useRouter();
  const params = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(messageFor(params.get("error")));

  const callbackUrl = params.get("callbackUrl");
  const destination = callbackUrl && callbackUrl.startsWith("/admin/") ? callbackUrl : PANEL_HOME;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);

    const res = await signIn("credentials", { email, password, redirect: false });
    if (!res?.ok) {
      setError("Those credentials didn't match an account.");
      setPending(false);
      return;
    }

    // Signing in succeeded — but this door is staff-only. Check the role the
    // session actually carries and refuse anything else, so a learner's
    // password can never open the panel.
    const session = await getSession();
    const role = session?.user?.role;
    if (role !== "ADMIN" && role !== "INSTRUCTOR") {
      await signOut({ redirect: false });
      setError("That account doesn't have creator access. Learners sign in at the member entrance.");
      setPending(false);
      return;
    }

    router.push(destination);
    router.refresh();
  }

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      {error && (
        <p className={styles.error} role="alert">
          <AlertCircle className={styles.errorIcon} />
          {error}
        </p>
      )}

      <div className={styles.field}>
        <Label htmlFor="admin-email">Work email</Label>
        <Input
          id="admin-email"
          type="email"
          autoComplete="username"
          placeholder="you@yourschool.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>

      <div className={styles.field}>
        <Label htmlFor="admin-password">Password</Label>
        <Input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>

      <Button type="submit" size="lg" className={styles.submit} disabled={pending}>
        {pending ? <Loader2 className={styles.spin} /> : null}
        {pending ? "Signing in…" : "Sign in to panel"}
      </Button>

      <div className={styles.divider}>
        <span>or</span>
      </div>

      <Button
        type="button"
        variant="outline"
        size="lg"
        className={styles.submit}
        onClick={() => signIn("google", { callbackUrl: destination })}
      >
        Continue with Google
      </Button>

      <p className={styles.footNote}>
        Access is granted by an existing admin — there&rsquo;s no self-serve staff signup.
      </p>
    </form>
  );
}
