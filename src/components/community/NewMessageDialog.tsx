"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import type { MemberDTO } from "@/lib/community-types";
import { initials } from "@/lib/utils";
import { RoleBadge } from "./RoleBadge";
import styles from "./NewMessageDialog.module.css";

export function NewMessageDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<MemberDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [starting, setStarting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && dialogRef.current) {
        // Simple focus trap: keep Tab inside the dialog.
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>('button, input, [href], [tabindex]:not([tabindex="-1"])');
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prevOverflow; };
  }, [onClose]);

  useEffect(() => {
    const term = q.trim();
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/community/members?q=${encodeURIComponent(term)}&take=8&sort=name`, { signal: controller.signal });
        if (res.ok) {
          const json: { members: MemberDTO[] } = await res.json();
          setResults(json.members);
        }
      } catch {
        /* aborted */
      } finally {
        setLoading(false);
      }
    }, term ? 250 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [q]);

  const start = async (userId: string) => {
    setStarting(userId);
    setError(null);
    try {
      const res = await fetch("/api/community/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't start the conversation.");
      onClose();
      router.push(`/community/messages/${json.id}`);
    } catch (err) {
      setError((err as Error).message);
      setStarting(null);
    }
  };

  return (
    <div className={styles.backdrop} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="new-message-title" ref={dialogRef}>
        <div className={styles.head}>
          <h2 id="new-message-title" className={styles.title}>New message</h2>
          <button type="button" className={styles.close} aria-label="Close" onClick={onClose}><X /></button>
        </div>
        <div className={styles.searchWrap}>
          <Search className={styles.searchIcon} />
          <input
            ref={inputRef}
            className={styles.searchInput}
            placeholder="Search members by name…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search members"
          />
          {loading && <Loader2 className={styles.spinner} />}
        </div>
        {error && <p className={styles.error}>{error}</p>}
        <ul className={styles.list}>
          {results.map((m) => (
            <li key={m.id}>
              <button type="button" className={styles.row} onClick={() => start(m.id)} disabled={starting !== null}>
                <Avatar src={m.image ?? undefined} initials={initials(m.name)} size="md" />
                <span className={styles.rowBody}>
                  <span className={styles.rowName}>{m.name} <RoleBadge role={m.role} /></span>
                  {m.headline && <span className={styles.rowMeta}>{m.headline}</span>}
                </span>
                {starting === m.id && <Loader2 className={styles.spinner} />}
              </button>
            </li>
          ))}
          {!loading && results.length === 0 && (
            <li className={styles.empty}>{q.trim() ? `No members match “${q.trim()}”.` : "Start typing to find a member."}</li>
          )}
        </ul>
      </div>
    </div>
  );
}
