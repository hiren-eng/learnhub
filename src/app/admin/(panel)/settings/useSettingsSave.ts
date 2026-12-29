"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Shared save plumbing for the settings forms: PATCHes the singleton, surfaces
 * the server's own error text inline, and refreshes the server component so the
 * saved values become the new defaults.
 */
export function useSettingsSave() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(body: Record<string, unknown>): Promise<boolean> {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error ?? "Couldn't save. Try again.");
        return false;
      }
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2000);
      router.refresh();
      return true;
    } catch {
      setError("Network error. Try again.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  return { save, saving, saved, error };
}
