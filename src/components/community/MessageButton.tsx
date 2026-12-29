"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import styles from "./MessageButton.module.css";

interface Props {
  userId: string;
  size?: "sm" | "md";
  variant?: "outline" | "primary";
  className?: string;
  label?: string;
}

/** Find-or-create a 1-to-1 conversation and jump into it. */
export function MessageButton({ userId, size = "md", variant = "outline", className = "", label = "Message" }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/community/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const json: { id?: string; error?: string } = await res.json().catch(() => ({}));
      if (!res.ok || !json.id) {
        setError(json.error ?? "Couldn't open a conversation.");
        return;
      }
      router.push(`/community/messages/${json.id}`);
    } catch {
      setError("Network error — try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <span className={[styles.wrap, className].filter(Boolean).join(" ")}>
      <Button type="button" size={size} variant={variant} onClick={start} disabled={loading} aria-busy={loading}>
        {loading ? <Loader2 className={`${styles.icon} ${styles.spin}`} /> : <MessageCircle className={styles.icon} />}
        {label}
      </Button>
      {error && <span role="alert" className={styles.error}>{error}</span>}
    </span>
  );
}
