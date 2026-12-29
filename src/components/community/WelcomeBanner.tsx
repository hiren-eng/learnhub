"use client";

import { useSyncExternalStore } from "react";
import styles from "./WelcomeBanner.module.css";

const KEY = "lh.welcome.dismissed";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function readDismissed() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function WelcomeBanner({ message, communityName }: { message: string; communityName: string }) {
  // Server snapshot = dismissed, so nothing flashes before hydration.
  const dismissed = useSyncExternalStore(subscribe, readDismissed, () => true);
  if (dismissed) return null;

  const dismiss = () => {
    try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ }
    listeners.forEach((l) => l());
  };

  return (
    <aside className={styles.note} role="status" aria-label={`Welcome to ${communityName}`}>
      <p className={styles.message}>{message}</p>
      <button type="button" className={styles.dismiss} onClick={dismiss}>Dismiss</button>
    </aside>
  );
}
