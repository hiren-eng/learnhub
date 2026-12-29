"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { SPACE_COLORS, type Privacy, type SpaceDTO } from "@/lib/community-types";
import { slugify } from "@/lib/utils";
import styles from "./SpaceForm.module.css";

const EMOJI = ["💬", "📣", "🎉", "❓", "💡", "🚀", "📚", "🛠️", "🎨", "🧠", "💼", "🎯", "🔥", "🌱", "🤝", "🎓", "📈", "🧪", "🎮", "☕", "🏆", "📝", "🔒", "⭐"];

const PRIVACY: { value: Privacy; label: string; hint: string; icon: React.ReactNode }[] = [
  { value: "PUBLIC", label: "Public", hint: "Anyone in the community can read and join.", icon: <Eye /> },
  { value: "PRIVATE", label: "Private", hint: "Listed, but joining requires approval. Content is members-only.", icon: <Lock /> },
  { value: "SECRET", label: "Secret", hint: "Hidden from non-members. Staff add members directly.", icon: <EyeOff /> },
];

interface Props {
  space?: SpaceDTO | null;
  onClose: () => void;
  onSaved?: (space: SpaceDTO) => void;
}

export function SpaceForm({ space, onClose, onSaved }: Props) {
  const router = useRouter();
  const editing = !!space;
  const [name, setName] = useState(space?.name ?? "");
  const [slug, setSlug] = useState(space?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(editing);
  const [emoji, setEmoji] = useState(space?.emoji ?? "💬");
  const [color, setColor] = useState(space?.color ?? SPACE_COLORS[0]);
  const [description, setDescription] = useState(space?.description ?? "");
  const [privacy, setPrivacy] = useState<Privacy>(space?.privacy ?? "PUBLIC");
  const [isLocked, setIsLocked] = useState(space?.isLocked ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const onNameChange = (v: string) => {
    setName(v);
    if (!slugTouched) setSlug(slugify(v));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim() || null,
        description: description.trim() || null,
        emoji: emoji.trim() || null,
        color,
        privacy,
        isLocked,
      };
      const res = await fetch(editing ? `/api/community/spaces/${space!.id}` : "/api/community/spaces", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't save the space.");
      onSaved?.(json as SpaceDTO);
      router.refresh();
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.backdrop} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="space-form-title" onSubmit={submit}>
        <div className={styles.head}>
          <h2 id="space-form-title" className={styles.title}>{editing ? "Edit space" : "New space"}</h2>
          <button type="button" className={styles.close} aria-label="Close" onClick={onClose}><X /></button>
        </div>

        <div className={styles.body}>
          <div className={styles.preview} style={{ background: `color-mix(in srgb, ${color} 14%, transparent)` }}>
            <span className={styles.previewEmoji}>{emoji || "#"}</span>
            <span className={styles.previewText}>
              <span className={styles.previewName}>{name || "Space name"}</span>
              <span className={styles.previewSlug}>/community/space/{slug || "slug"}</span>
            </span>
          </div>

          <div className={styles.grid}>
            <div className={styles.field}>
              <Label htmlFor="space-name">Name</Label>
              <Input id="space-name" autoFocus value={name} onChange={(e) => onNameChange(e.target.value)} placeholder="e.g. Wins" required minLength={2} maxLength={60} />
            </div>
            <div className={styles.field}>
              <Label htmlFor="space-slug">URL slug</Label>
              <Input
                id="space-slug"
                value={slug}
                onChange={(e) => { setSlugTouched(true); setSlug(slugify(e.target.value).replace(/-+$/, "") || e.target.value.toLowerCase()); }}
                placeholder="wins"
                pattern="[a-z0-9-]+"
                maxLength={60}
              />
            </div>
          </div>

          <div className={styles.field}>
            <Label htmlFor="space-emoji">Icon</Label>
            <div className={styles.emojiRow}>
              <Input id="space-emoji" className={styles.emojiInput} value={emoji} onChange={(e) => setEmoji(e.target.value.slice(0, 4))} maxLength={8} aria-label="Emoji" />
              <div className={styles.emojiGrid} role="listbox" aria-label="Pick an emoji">
                {EMOJI.map((e) => (
                  <button key={e} type="button" role="option" aria-selected={emoji === e} className={[styles.emojiBtn, emoji === e ? styles.emojiActive : ""].join(" ")} onClick={() => setEmoji(e)}>{e}</button>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.field}>
            <Label>Colour</Label>
            <div className={styles.swatches}>
              {SPACE_COLORS.map((c) => (
                <button key={c} type="button" className={[styles.swatch, color === c ? styles.swatchActive : ""].join(" ")} style={{ background: c }} aria-label={c} aria-pressed={color === c} onClick={() => setColor(c)} />
              ))}
            </div>
          </div>

          <div className={styles.field}>
            <Label htmlFor="space-desc">Description</Label>
            <Textarea id="space-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this space for?" maxLength={500} rows={3} />
          </div>

          <div className={styles.field}>
            <Label>Privacy</Label>
            <div className={styles.privacyGrid} role="radiogroup" aria-label="Privacy">
              {PRIVACY.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  role="radio"
                  aria-checked={privacy === p.value}
                  className={[styles.privacyCard, privacy === p.value ? styles.privacyActive : ""].join(" ")}
                  onClick={() => setPrivacy(p.value)}
                >
                  <span className={styles.privacyIcon}>{p.icon}</span>
                  <span className={styles.privacyLabel}>{p.label}</span>
                  <span className={styles.privacyHint}>{p.hint}</span>
                </button>
              ))}
            </div>
          </div>

          <label className={styles.toggleRow}>
            <input type="checkbox" checked={isLocked} onChange={(e) => setIsLocked(e.target.checked)} className={styles.checkbox} />
            <span className={styles.toggleText}>
              <span className={styles.toggleLabel}>Only moderators can post</span>
              <span className={styles.toggleHint}>Members can still comment and react — ideal for announcements.</span>
            </span>
          </label>

          {error && <p className={styles.error}>{error}</p>}
        </div>

        <div className={styles.foot}>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving || name.trim().length < 2}>
            {saving && <Loader2 size={14} className={styles.spin} />}
            {editing ? "Save changes" : "Create space"}
          </Button>
        </div>
      </form>
    </div>
  );
}
