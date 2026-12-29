"use client";

import { useEffect, useState } from "react";
import styles from "./page.module.css";

/* Countdown to the live date/time (feedback §6).
 *
 * Renders nothing on the server and on the first client paint: the remaining
 * time depends on the viewer's clock, so painting a server-computed value would
 * guarantee a hydration mismatch and a visible flicker. */

interface Parts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function remaining(target: number): Parts | null {
  const ms = target - Date.now();
  if (ms <= 0) return null;
  const total = Math.floor(ms / 1000);
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

export function Countdown({ startsAt }: { startsAt: string }) {
  const target = new Date(startsAt).getTime();
  const [parts, setParts] = useState<Parts | null>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const tick = () => {
      const next = remaining(target);
      setParts(next);
      setStarted(next === null);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);

  if (started) {
    return <p className={styles.countdownLive}>We&apos;re live now</p>;
  }
  if (!parts) {
    // Reserve the row's height so the page doesn't jump when the clock arrives.
    return <div className={styles.countdownPlaceholder} aria-hidden />;
  }

  const units: { value: number; label: string }[] = [
    { value: parts.days, label: parts.days === 1 ? "day" : "days" },
    { value: parts.hours, label: "hrs" },
    { value: parts.minutes, label: "min" },
    { value: parts.seconds, label: "sec" },
  ];
  // Days only matter when there are some; a two-hour countdown reads better
  // without a leading "0 days".
  const shown = parts.days > 0 ? units : units.slice(1);

  return (
    <p className={styles.countdown} aria-live="off">
      {shown.map((u) => (
        <span key={u.label} className={styles.countUnit}>
          <span className={styles.countValue}>{String(u.value).padStart(2, "0")}</span>
          <span className={styles.countLabel}>{u.label}</span>
        </span>
      ))}
    </p>
  );
}
