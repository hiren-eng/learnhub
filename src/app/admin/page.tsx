import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminLoginForm } from "./AdminLoginForm";
import styles from "./page.module.css";
import { BRAND } from "@/lib/site-content";
import { Wordmark } from "@/components/brand/Wordmark";

export const metadata: Metadata = {
  title: `Staff sign-in — ${BRAND.name}`,
  description: `Sign in to the ${BRAND.name} creator panel.`,
  robots: { index: false, follow: false },
};

// The staff door. Deliberately a different page from the member sign-in at
// /login: different destination, different copy, and it refuses accounts that
// don't carry a staff role (enforced again in src/proxy.ts).
export default function AdminLoginPage() {
  return (
    <main className={styles.page}>
      <div className={styles.panel}>
        <div className={styles.brand}>
          <Wordmark height={22} />
        </div>

        <p className={styles.eyebrow}>Creator panel</p>
        <h1 className={styles.title}>Staff sign-in</h1>
        <p className={styles.standfirst}>
          For admins and instructors. Learners sign in at{" "}
          <a className={styles.inlineLink} href="/login">
            the member entrance
          </a>
          .
        </p>

        <Suspense fallback={<div className={styles.formFallback} />}>
          <AdminLoginForm />
        </Suspense>
      </div>
    </main>
  );
}
