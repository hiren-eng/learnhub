"use client";

import { useEffect, useRef, useState } from "react";
import { ThumbsUp } from "lucide-react";
import { REACTION_META, REACTION_TYPES, type ReactionType } from "@/lib/community-types";
import styles from "./ReactionButton.module.css";

export interface ReactionState {
  reactions: { type: ReactionType; count: number }[];
  viewerReaction: ReactionType | null;
  reactionsCount: number;
}

interface Props extends ReactionState {
  postId: string;
  onChange?: (state: ReactionState) => void;
}

function applyLocal(state: ReactionState, next: ReactionType | null): ReactionState {
  const map = new Map(state.reactions.map((r) => [r.type, r.count]));
  if (state.viewerReaction) map.set(state.viewerReaction, Math.max(0, (map.get(state.viewerReaction) ?? 1) - 1));
  if (next) map.set(next, (map.get(next) ?? 0) + 1);
  const reactions = Array.from(map.entries()).filter(([, c]) => c > 0).map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count);
  return { reactions, viewerReaction: next, reactionsCount: reactions.reduce((n, r) => n + r.count, 0) };
}

export function ReactionButton({ postId, reactions, viewerReaction, reactionsCount, onChange }: Props) {
  const [state, setState] = useState<ReactionState>({ reactions, viewerReaction, reactionsCount });
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);

  const [synced, setSynced] = useState({ reactions, viewerReaction, reactionsCount });
  if (synced.reactions !== reactions || synced.viewerReaction !== viewerReaction || synced.reactionsCount !== reactionsCount) {
    const next = { reactions, viewerReaction, reactionsCount };
    setSynced(next);
    setState(next);
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, [open]);

  const clearTimers = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    if (pressTimer.current) clearTimeout(pressTimer.current);
    hoverTimer.current = null;
    pressTimer.current = null;
  };

  const react = async (type: ReactionType) => {
    if (busy) return;
    setOpen(false);
    const previous = state;
    const next = state.viewerReaction === type ? null : type;
    const optimistic = applyLocal(state, next);
    setState(optimistic);
    onChange?.(optimistic);
    setBusy(true);
    try {
      const res = await fetch(`/api/community/posts/${postId}/react`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type }),
      });
      if (!res.ok) throw new Error();
      const json = (await res.json()) as ReactionState;
      setState(json);
      onChange?.(json);
    } catch {
      setState(previous);
      onChange?.(previous);
    } finally {
      setBusy(false);
    }
  };

  const current = state.viewerReaction ? REACTION_META[state.viewerReaction] : null;
  const top = state.reactions.slice(0, 3);
  const summary = state.reactions.map((r) => `${REACTION_META[r.type].label} ${r.count}`).join(" · ");

  return (
    <div
      ref={wrapRef}
      className={styles.wrap}
      onMouseEnter={() => { clearTimers(); hoverTimer.current = setTimeout(() => setOpen(true), 350); }}
      onMouseLeave={() => { clearTimers(); hoverTimer.current = setTimeout(() => setOpen(false), 250); }}
    >
      {open && (
        <div className={styles.picker} role="menu" onMouseEnter={clearTimers}>
          {REACTION_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              role="menuitem"
              className={[styles.pick, state.viewerReaction === t ? styles.pickActive : ""].join(" ")}
              onClick={() => react(t)}
              title={REACTION_META[t].label}
              aria-label={REACTION_META[t].label}
            >
              <span className={styles.pickEmoji}>{REACTION_META[t].emoji}</span>
              <span className={styles.pickLabel}>{REACTION_META[t].label}</span>
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className={[styles.btn, current ? styles.btnActive : ""].join(" ")}
        aria-pressed={!!current}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={current ? `You reacted ${current.label}. ${state.reactionsCount} in total.` : "React to this post"}
        title={summary || "React to this post"}
        disabled={busy}
        onClick={() => {
          if (longPressed.current) { longPressed.current = false; return; }
          void react(state.viewerReaction ?? "LIKE");
        }}
        onTouchStart={() => { longPressed.current = false; pressTimer.current = setTimeout(() => { longPressed.current = true; setOpen(true); }, 400); }}
        onTouchEnd={clearTimers}
        onTouchMove={clearTimers}
        onKeyDown={(e) => { if (e.key === "ArrowUp") { e.preventDefault(); setOpen(true); } }}
      >
        {state.reactionsCount > 0 ? (
          <>
            <span className={styles.stack}>
              {top.map((r) => (
                <span key={r.type} className={styles.stackEmoji}>{REACTION_META[r.type].emoji}</span>
              ))}
            </span>
            <span className={styles.count}>{state.reactionsCount}</span>
          </>
        ) : (
          <>
            <ThumbsUp className={styles.icon} />
            <span className={styles.label}>React</span>
          </>
        )}
      </button>
    </div>
  );
}
