"use client";

import { useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Select } from "@/components/ui/Select";
import { initials } from "@/lib/utils";
import type { SchoolSettingsDTO } from "@/lib/school-settings";
import { useSettingsSave } from "./useSettingsSave";
import styles from "./page.module.css";

const TIMEZONES = [
  "UTC",
  "Asia/Kolkata",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Australia/Sydney",
];

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
];

export function GeneralForm({ settings }: { settings: SchoolSettingsDTO }) {
  const { save, saving, saved, error } = useSettingsSave();
  const [name, setName] = useState(settings.name);
  const [description, setDescription] = useState(settings.description ?? "");
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail ?? "");
  const [timezone, setTimezone] = useState(settings.timezone);
  const [language, setLanguage] = useState(settings.language);
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl ?? "");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onPickLogo(file: File) {
    setUploading(true);
    setUploadError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/community/upload", { method: "POST", body: form });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUploadError(json?.error ?? "Upload failed.");
        return;
      }
      setLogoUrl(json.url);
    } catch {
      setUploadError("Upload failed. Try again.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>School profile</h2>
      </div>

      <div className={styles.formStack}>
        <div className={styles.field}>
          <Label htmlFor="schoolName">School name</Label>
          <Input id="schoolName" value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div className={styles.field}>
          <Label htmlFor="schoolDesc">Description</Label>
          <Textarea
            id="schoolDesc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What do you teach, and who is it for?"
          />
        </div>

        <div className={styles.logoRow}>
          <Avatar size="xl" src={logoUrl || undefined} initials={initials(name || "School")} />
          <div className={styles.logoMeta}>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void onPickLogo(file);
                e.target.value = "";
              }}
            />
            <Button
              variant="outline"
              size="sm"
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              {uploading ? <Loader2 className={styles.spin} /> : <Upload size={13} />}
              {uploading ? "Uploading…" : "Upload logo"}
            </Button>
            <p className={styles.mutedText}>PNG or SVG, 512×512 recommended</p>
            {uploadError && <p className={styles.errorText}>{uploadError}</p>}
          </div>
        </div>

        <div className={styles.field}>
          <Label htmlFor="supportEmail">Support email</Label>
          <Input
            id="supportEmail"
            type="email"
            value={supportEmail}
            onChange={(e) => setSupportEmail(e.target.value)}
            placeholder="help@yourschool.com"
          />
        </div>

        <div className={styles.twoCol}>
          <div className={styles.field}>
            <Label htmlFor="timezone">Timezone</Label>
            <Select id="timezone" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </Select>
          </div>
          <div className={styles.field}>
            <Label htmlFor="language">Language</Label>
            <Select id="language" value={language} onChange={(e) => setLanguage(e.target.value)}>
              {LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>{l.label}</option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      <div className={styles.sectionFooter}>
        {error && <p className={styles.errorText}>{error}</p>}
        {saved && !error && <p className={styles.savedText}>Saved</p>}
        <Button
          disabled={saving}
          onClick={() =>
            save({ name, description, supportEmail, timezone, language, logoUrl })
          }
        >
          {saving ? <Loader2 className={styles.spin} /> : null}
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </section>
  );
}
