"use client";

import { useEffect, useRef } from "react";

/**
 * Runs `fn` immediately and then every `ms` while the tab is visible.
 * Pauses when `document.hidden`, resumes (and refreshes) on focus.
 * Swap for Pusher subscriptions later without touching callers (FRONTEND.md §11).
 */
export function usePolling(fn: () => void | Promise<void>, ms: number, enabled = true) {
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const tick = () => { void fnRef.current(); };
    const start = () => { if (!timer) { tick(); timer = setInterval(tick, ms); } };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    const onVisibility = () => (document.hidden ? stop() : start());
    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => { stop(); document.removeEventListener("visibilitychange", onVisibility); };
  }, [ms, enabled]);
}
