"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Clock, Loader2, LogOut, Plus, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { SpaceDTO } from "@/lib/community-types";
import styles from "./JoinButton.module.css";

export function JoinButton({ space }: { space: SpaceDTO }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hover, setHover] = useState(false);

  const act = async (action: "join" | "leave") => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/community/spaces/${space.id}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (space.viewerStatus === "BLOCKED") {
    return <span className={styles.note}>You can&apos;t join this space.</span>;
  }

  let button: React.ReactNode;
  if (space.viewerStatus === "APPROVED") {
    button = (
      <Button
        variant="outline"
        className={[styles.joined, hover ? styles.leaveHover : ""].join(" ")}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        onClick={() => act("leave")}
        disabled={busy}
        aria-label={hover ? "Leave space" : "Joined"}
      >
        {busy ? <Loader2 className={styles.spin} /> : hover ? <LogOut className={styles.icon} /> : <Check className={styles.icon} />}
        {hover ? "Leave" : "Joined"}
      </Button>
    );
  } else if (space.viewerStatus === "PENDING") {
    button = (
      <Button variant="outline" onClick={() => act("leave")} disabled={busy} title="Click to cancel your request">
        {busy ? <Loader2 className={styles.spin} /> : <Clock className={styles.icon} />}
        Pending…
      </Button>
    );
  } else if (space.privacy === "SECRET") {
    button = <span className={styles.note}>Invite only</span>;
  } else if (space.privacy === "PRIVATE") {
    button = (
      <Button onClick={() => act("join")} disabled={busy}>
        {busy ? <Loader2 className={styles.spin} /> : <Send className={styles.icon} />}
        Request to join
      </Button>
    );
  } else {
    button = (
      <Button onClick={() => act("join")} disabled={busy}>
        {busy ? <Loader2 className={styles.spin} /> : <Plus className={styles.icon} />}
        Join space
      </Button>
    );
  }

  return (
    <div className={styles.wrap}>
      {button}
      {error && <span className={styles.error}>{error}</span>}
    </div>
  );
}
