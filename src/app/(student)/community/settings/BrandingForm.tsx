"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Select } from "@/components/ui/Select";
import { SPACE_COLORS, type CommunityDTO, type Privacy } from "@/lib/community-types";
import styles from "./forms.module.css";

// Matches --color-primary in globals.css; storing null keeps the portal on the
// system default instead of pinning a hard-coded hex.
const DEFAULT_ACCENT = "#d2531f";

export function BrandingForm({ community }: { community: CommunityDTO }) {
  const router = useRouter();
  const [name, setName] = useState(community.name);
  const [tagline, setTagline] = useState(community.tagline ?? "");
  const [description, setDescription] = useState(community.description ?? "");
  const [primaryColor, setPrimaryColor] = useState(community.primaryColor ?? DEFAULT_ACCENT);
  const [welcomeMessage, setWelcomeMessage] = useState(community.welcomeMessage ?? "");
  const [privacy, setPrivacy] = useState<Privacy>(community.privacy);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch("/api/community/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          tagline: tagline.trim() || null,
          description: description.trim() || null,
          primaryColor: primaryColor.toLowerCase() === DEFAULT_ACCENT ? null : primaryColor,
          welcomeMessage: welcomeMessage.trim() || null,
          privacy,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't save settings.");
      setSaved(true);
      router.refresh();
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <section className={styles.group}>
        <p className={styles.groupLabel}>Identity</p>
        <div className={styles.stack}>
          <div className={styles.grid2}>
            <div className={styles.field}>
              <Label htmlFor="c-name">Community name</Label>
              <Input id="c-name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={80} />
            </div>
            <div className={styles.field}>
              <Label htmlFor="c-tagline">Tagline</Label>
              <Input id="c-tagline" value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Learn together, win together." maxLength={140} />
            </div>
          </div>

          <div className={styles.field}>
            <Label htmlFor="c-desc">Description</Label>
            <Textarea id="c-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={1000} placeholder="Shown in the About card on the community home." />
          </div>

          <div className={styles.field}>
            <Label>Accent colour</Label>
            <div className={styles.colorRow}>
              <div className={styles.swatches}>
                {SPACE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={[styles.swatch, primaryColor.toLowerCase() === c ? styles.swatchActive : ""].join(" ")}
                    style={{ background: c }}
                    aria-label={c}
                    aria-pressed={primaryColor.toLowerCase() === c}
                    onClick={() => setPrimaryColor(c)}
                  />
                ))}
              </div>
              <label className={styles.colorPicker}>
                <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} aria-label="Custom accent colour" />
                <span className={styles.colorHex}>{primaryColor}</span>
              </label>
              <div className={styles.previewChip} style={{ background: primaryColor }}>
                <span className={styles.previewChipText}>Button</span>
              </div>
            </div>
            <p className={styles.help}>Re-tints buttons, links and highlights across the member portal. The default is LearnHub orange.</p>
          </div>

          <div className={styles.field}>
            <Label htmlFor="c-welcome">Welcome message</Label>
            <Textarea id="c-welcome" value={welcomeMessage} onChange={(e) => setWelcomeMessage(e.target.value)} rows={3} maxLength={600} placeholder="👋 Welcome! Introduce yourself in #general…" />
            <p className={styles.help}>Shown as a dismissible banner the first time a member opens the community.</p>
          </div>

          <div className={styles.field}>
            <Label htmlFor="c-privacy">Community privacy</Label>
            <Select id="c-privacy" value={privacy} onChange={(e) => setPrivacy(e.target.value as Privacy)} className={styles.selectNarrow}>
              <option value="PUBLIC">Public</option>
              <option value="PRIVATE">Private</option>
              <option value="SECRET">Secret</option>
            </Select>
            <p className={styles.help}>All community pages currently require a login; read-only guest access for public communities is on the roadmap (FRONTEND.md §14).</p>
          </div>

          {error && <p className={styles.error}>{error}</p>}

          <div className={styles.actions}>
            {saved && <span className={styles.savedNote}><Check size={14} /> Saved</span>}
            <Button type="submit" disabled={saving || name.trim().length < 2}>
              {saving && <Loader2 size={14} className={styles.spin} />}
              Save changes
            </Button>
          </div>
        </div>
      </section>
    </form>
  );
}
