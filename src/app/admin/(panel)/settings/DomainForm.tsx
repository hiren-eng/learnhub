"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import type { SchoolSettingsDTO } from "@/lib/school-settings";
import { useSettingsSave } from "./useSettingsSave";
import styles from "./page.module.css";

export function DomainForm({ settings }: { settings: SchoolSettingsDTO }) {
  const { save, saving, saved, error } = useSettingsSave();
  const [subdomain, setSubdomain] = useState(settings.subdomain ?? "");
  const [customDomain, setCustomDomain] = useState(settings.customDomain ?? "");

  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>Domains</h2>
      </div>

      <div className={styles.formStack}>
        <div className={styles.field}>
          <Label htmlFor="subdomain">Subdomain</Label>
          <div className={styles.suffixField}>
            <Input
              id="subdomain"
              value={subdomain}
              onChange={(e) => setSubdomain(e.target.value)}
              placeholder="your-school"
            />
            <span className={styles.suffixChip}>.learnhub.app</span>
          </div>
          <p className={styles.mutedText}>
            Lowercase letters, numbers and hyphens, 2–39 characters.
          </p>
        </div>

        <div className={styles.field}>
          <Label htmlFor="customDomain">Custom domain</Label>
          <Input
            id="customDomain"
            value={customDomain}
            onChange={(e) => setCustomDomain(e.target.value)}
            placeholder="academy.yourdomain.com"
          />
          <p className={styles.mutedText}>
            Saved here for reference. DNS verification isn&apos;t wired up yet — point the domain at
            your host manually for now.
          </p>
        </div>
      </div>

      <div className={styles.sectionFooter}>
        {error && <p className={styles.errorText}>{error}</p>}
        {saved && !error && <p className={styles.savedText}>Saved</p>}
        <Button disabled={saving} onClick={() => save({ subdomain, customDomain })}>
          {saving ? <Loader2 className={styles.spin} /> : null}
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </section>
  );
}
