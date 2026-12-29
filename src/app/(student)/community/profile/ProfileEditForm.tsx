"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { Camera, Check, Loader2, Upload, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { COVER_COLORS, type ProfileDTO } from "@/lib/community-types";
import { initials } from "@/lib/utils";
import styles from "./ProfileEditForm.module.css";

const MAX_BIO = 1000;
const MAX_INTERESTS = 12;

interface FormState {
  name: string;
  username: string;
  headline: string;
  bio: string;
  location: string;
  website: string;
  image: string;
  coverColor: string;
  interests: string[];
}

export function ProfileEditForm({ profile }: { profile: ProfileDTO }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormState>({
    name: profile.name,
    username: profile.username ?? "",
    headline: profile.headline ?? "",
    bio: profile.bio ?? "",
    location: profile.location ?? "",
    website: profile.website ?? "",
    image: profile.image ?? "",
    coverColor: profile.coverColor ?? "",
    interests: profile.interests,
  });
  const [interestDraft, setInterestDraft] = useState("");
  const [imageUrlDraft, setImageUrlDraft] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const addInterest = (raw: string) => {
    const value = raw.trim().replace(/,+$/, "");
    if (!value) return;
    setForm((f) => {
      if (f.interests.length >= MAX_INTERESTS || f.interests.some((i) => i.toLowerCase() === value.toLowerCase())) return f;
      return { ...f, interests: [...f.interests, value.slice(0, 30)] };
    });
    setInterestDraft("");
  };

  const onInterestKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addInterest(interestDraft);
    } else if (e.key === "Backspace" && !interestDraft && form.interests.length) {
      set("interests", form.interests.slice(0, -1));
    }
  };

  const uploadPhoto = async (file: File) => {
    setUploading(true);
    setStatus(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/community/upload", { method: "POST", body: fd });
      const json: { url?: string; error?: string } = await res.json().catch(() => ({}));
      if (!res.ok || !json.url) {
        setStatus({ kind: "error", text: json.error ?? "Upload failed." });
        return;
      }
      set("image", json.url);
    } catch {
      setStatus({ kind: "error", text: "Upload failed — check your connection." });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/community/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          username: form.username.trim().toLowerCase() || null,
          headline: form.headline.trim() || null,
          bio: form.bio.trim() || null,
          location: form.location.trim() || null,
          website: form.website.trim() || null,
          image: form.image.trim() || null,
          coverColor: form.coverColor || null,
          interests: form.interests,
        }),
      });
      const json: { error?: string } = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus({ kind: "error", text: json.error ?? "Couldn't save your profile." });
        return;
      }
      setStatus({ kind: "ok", text: "Profile saved." });
      router.refresh();
    } catch {
      setStatus({ kind: "error", text: "Network error — try again." });
    } finally {
      setSaving(false);
    }
  };

  const displayName = form.name.trim() || profile.name;

  return (
    <form onSubmit={submit} className={styles.form} noValidate>
      {/* ── Identity ──────────────────────────────────────────────────── */}
      <section className={styles.group}>
        <h2 className={styles.groupTitle}>Identity</h2>

        <div className={styles.photo}>
          <div className={styles.avatarWrap}>
            <Avatar src={form.image || undefined} initials={initials(displayName)} size="xl" />
            <button type="button" className={styles.avatarBtn} onClick={() => fileRef.current?.click()} aria-label="Change photo" disabled={uploading}>
              {uploading ? <Loader2 className={styles.spin} /> : <Camera />}
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp,image/avif"
            hidden
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadPhoto(f); }}
          />
          <div className={styles.photoControls}>
            <div className={styles.photoRow}>
              <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
                {uploading ? <Loader2 className={`${styles.btnIcon} ${styles.spin}`} /> : <Upload className={styles.btnIcon} />}
                Upload photo
              </Button>
              {form.image && (
                <button type="button" className={styles.removeLink} onClick={() => set("image", "")}>Remove photo</button>
              )}
            </div>
            <div className={styles.urlRow}>
              <Input
                placeholder="…or paste an image URL"
                value={imageUrlDraft}
                onChange={(e) => setImageUrlDraft(e.target.value)}
                aria-label="Image URL"
              />
              <Button type="button" variant="secondary" size="sm" disabled={!imageUrlDraft.trim()} onClick={() => { set("image", imageUrlDraft.trim()); setImageUrlDraft(""); }}>
                Use
              </Button>
            </div>
            <p className={styles.hint}>JPG, PNG, GIF or WebP up to 10 MB.</p>
          </div>
        </div>

        <div className={styles.grid2}>
          <div className={styles.field}>
            <Label htmlFor="pf-name">Name</Label>
            <Input id="pf-name" value={form.name} onChange={(e) => set("name", e.target.value)} required minLength={2} maxLength={60} />
          </div>
          <div className={styles.field}>
            <Label htmlFor="pf-username">Username</Label>
            <div className={styles.prefixed}>
              <span className={styles.prefix}>@</span>
              <Input
                id="pf-username"
                className={styles.prefixedInput}
                value={form.username}
                onChange={(e) => set("username", e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
                maxLength={24}
                placeholder="yourname"
                autoComplete="off"
              />
            </div>
            <p className={styles.hint}>3–24 characters: a–z, 0–9, - and _.</p>
          </div>
        </div>

        <div className={styles.field}>
          <Label htmlFor="pf-headline">Headline</Label>
          <Input id="pf-headline" value={form.headline} onChange={(e) => set("headline", e.target.value)} maxLength={120} placeholder="Frontend developer · learning system design" />
        </div>
      </section>

      {/* ── About ─────────────────────────────────────────────────────── */}
      <section className={styles.group}>
        <h2 className={styles.groupTitle}>About</h2>

        <div className={styles.field}>
          <div className={styles.labelRow}>
            <Label htmlFor="pf-bio">Bio</Label>
            <span className={[styles.counter, form.bio.length > MAX_BIO ? styles.counterOver : ""].filter(Boolean).join(" ")}>{form.bio.length}/{MAX_BIO}</span>
          </div>
          <Textarea id="pf-bio" value={form.bio} onChange={(e) => set("bio", e.target.value)} maxLength={MAX_BIO} rows={5} placeholder="What are you working on? What can people ask you about?" />
        </div>

        <div className={styles.grid2}>
          <div className={styles.field}>
            <Label htmlFor="pf-location">Location</Label>
            <Input id="pf-location" value={form.location} onChange={(e) => set("location", e.target.value)} maxLength={80} placeholder="Mumbai, India" />
          </div>
          <div className={styles.field}>
            <Label htmlFor="pf-website">Website</Label>
            <Input id="pf-website" type="url" value={form.website} onChange={(e) => set("website", e.target.value)} maxLength={200} placeholder="https://yoursite.com" inputMode="url" />
          </div>
        </div>

        <div className={styles.field}>
          <div className={styles.labelRow}>
            <Label htmlFor="pf-interests">Interests</Label>
            <span className={styles.counter}>{form.interests.length}/{MAX_INTERESTS}</span>
          </div>
          <div className={styles.tagInput} onClick={() => document.getElementById("pf-interests")?.focus()}>
            {form.interests.map((tag) => (
              <span key={tag} className={styles.tag}>
                {tag}
                <button type="button" aria-label={`Remove ${tag}`} onClick={() => set("interests", form.interests.filter((t) => t !== tag))}><X /></button>
              </span>
            ))}
            <input
              id="pf-interests"
              className={styles.tagField}
              value={interestDraft}
              onChange={(e) => setInterestDraft(e.target.value)}
              onKeyDown={onInterestKey}
              onBlur={() => addInterest(interestDraft)}
              placeholder={form.interests.length ? "" : "React, design systems, marketing…"}
              disabled={form.interests.length >= MAX_INTERESTS}
              maxLength={30}
            />
          </div>
          <p className={styles.hint}>Press Enter or comma to add.</p>
        </div>
      </section>

      {/* ── Appearance ────────────────────────────────────────────────── */}
      <section className={styles.group}>
        <h2 className={styles.groupTitle}>Appearance</h2>
        <div className={styles.field}>
          <Label>Accent colour</Label>
          <div className={styles.swatches} role="radiogroup" aria-label="Accent colour">
            {COVER_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={form.coverColor === c}
                aria-label={c}
                className={[styles.swatch, form.coverColor === c ? styles.swatchActive : ""].filter(Boolean).join(" ")}
                style={{ background: c }}
                onClick={() => set("coverColor", form.coverColor === c ? "" : c)}
              >
                {form.coverColor === c && <Check />}
              </button>
            ))}
          </div>
          <p className={styles.hint}>Shown as a thin rule under your name on your profile.</p>
        </div>
      </section>

      <div className={styles.footer}>
        {status && (
          <p role="status" className={[styles.status, status.kind === "ok" ? styles.statusOk : styles.statusError].join(" ")}>
            {status.kind === "ok" && <Check />}{status.text}
          </p>
        )}
        <Button type="submit" disabled={saving || uploading || form.name.trim().length < 2}>
          {saving ? <Loader2 className={`${styles.btnIcon} ${styles.spin}`} /> : null}
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
