"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/Button";
import styles from "./page.module.css";

type Role = "ADMIN" | "INSTRUCTOR" | "STUDENT";

interface Props {
  userId: string;
  name: string;
  role: Role;
  isSelf: boolean;
}

const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "admin",
  INSTRUCTOR: "instructor",
  STUDENT: "student",
};

export function MemberRowActions({ userId, name, role, isSelf }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open && !confirming) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setConfirming(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setConfirming(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, confirming]);

  async function send(method: "PATCH" | "DELETE", body?: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/members/${userId}`, {
        method,
        ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error ?? "Something went wrong.");
        return;
      }
      setOpen(false);
      setConfirming(false);
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const roles: Role[] = ["STUDENT", "INSTRUCTOR", "ADMIN"];

  return (
    <div className={styles.actionsWrap} ref={wrapRef}>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Actions for ${name}`}
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v);
          setConfirming(false);
          setError(null);
        }}
      >
        <MoreHorizontal size={16} />
      </Button>

      {open && (
        <div className={styles.menu} role="menu">
          {error && <p className={styles.menuError}>{error}</p>}

          {isSelf ? (
            <p className={styles.menuNote}>This is your own account.</p>
          ) : confirming ? (
            <div className={styles.confirm}>
              <p className={styles.menuNote}>Remove {name} and all their activity?</p>
              <div className={styles.confirmRow}>
                <Button variant="danger" size="sm" disabled={busy} onClick={() => send("DELETE")}>
                  {busy ? <Loader2 className={styles.spin} /> : null}
                  Remove
                </Button>
                <Button variant="ghost" size="sm" disabled={busy} onClick={() => setConfirming(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <>
              <p className={styles.menuLabel}>Change role</p>
              {roles.map((r) => (
                <button
                  key={r}
                  type="button"
                  role="menuitem"
                  className={styles.menuItem}
                  disabled={busy || r === role}
                  onClick={() => send("PATCH", { role: r })}
                >
                  Make {ROLE_LABEL[r]}
                  {r === role && <span className={styles.menuCurrent}>current</span>}
                </button>
              ))}
              <div className={styles.menuDivider} />
              <button
                type="button"
                role="menuitem"
                className={[styles.menuItem, styles.menuDanger].join(" ")}
                onClick={() => setConfirming(true)}
              >
                Remove member
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
