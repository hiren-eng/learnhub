"use client";

import { useState } from "react";
import type { NotificationPrefs, SchoolSettingsDTO } from "@/lib/school-settings";
import { useSettingsSave } from "./useSettingsSave";
import styles from "./page.module.css";

interface Item {
  id: keyof NotificationPrefs;
  title: string;
  description: string;
}

const GROUPS: { label: string; items: Item[] }[] = [
  {
    label: "Email",
    items: [
      { id: "enrollment", title: "New enrollment", description: "When a member enrolls in one of your courses." },
      { id: "completion", title: "Course completed", description: "When a member finishes a course." },
      { id: "community", title: "New community post", description: "When someone posts in your community spaces." },
      { id: "weekly", title: "Weekly summary", description: "A Monday digest of revenue, enrollments and engagement." },
    ],
  },
  {
    label: "Marketing",
    items: [
      { id: "product", title: "Product updates", description: "New LearnHub features and improvements." },
      { id: "tips", title: "Tips & tutorials", description: "Occasional guides to help you grow your school." },
    ],
  },
];

function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <label className={styles.switch}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        aria-label={label}
      />
      <span className={styles.track} />
    </label>
  );
}

export function NotificationsForm({ settings }: { settings: SchoolSettingsDTO }) {
  const { save, saving, saved, error } = useSettingsSave();
  const [prefs, setPrefs] = useState<NotificationPrefs>(settings.notifications);

  // Each toggle saves on the spot — a settings switch that needs a separate
  // "save" step invites people to lose the change.
  const toggle = async (id: keyof NotificationPrefs, value: boolean) => {
    const next = { ...prefs, [id]: value };
    setPrefs(next);
    const ok = await save({ notifications: next });
    if (!ok) setPrefs(prefs); // roll back to what the server still has
  };

  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>Notification preferences</h2>
        {saving && <span className={styles.mutedText}>Saving…</span>}
        {saved && !saving && <span className={styles.savedText}>Saved</span>}
      </div>

      {error && <p className={styles.errorText}>{error}</p>}

      <div className={styles.notifStack}>
        {GROUPS.map((group) => (
          <div key={group.label} className={styles.notifGroup}>
            <p className={styles.sectionLabel}>{group.label}</p>
            {group.items.map((item) => (
              <div key={item.id} className={styles.toggleRow}>
                <div className={styles.toggleText}>
                  <p className={styles.rowTitle}>{item.title}</p>
                  <p className={styles.mutedText}>{item.description}</p>
                </div>
                <Switch
                  checked={prefs[item.id]}
                  onChange={(v) => void toggle(item.id, v)}
                  label={item.title}
                  disabled={saving}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
