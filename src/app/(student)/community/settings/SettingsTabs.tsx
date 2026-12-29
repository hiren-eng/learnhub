import Link from "next/link";
import { Link2, Palette, Shapes, UserCheck } from "lucide-react";
import styles from "./SettingsTabs.module.css";

export type SettingsTab = "branding" | "spaces" | "requests" | "links";

const TABS: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
  { id: "branding", label: "Branding", icon: <Palette /> },
  { id: "spaces", label: "Spaces", icon: <Shapes /> },
  { id: "requests", label: "Requests", icon: <UserCheck /> },
  { id: "links", label: "Links", icon: <Link2 /> },
];

export function SettingsTabs({ active, counts }: { active: SettingsTab; counts: Partial<Record<SettingsTab, number>> }) {
  return (
    <nav className={styles.tabs} aria-label="Settings sections">
      {TABS.map((t) => {
        const count = counts[t.id];
        const isActive = t.id === active;
        return (
          <Link
            key={t.id}
            href={`/community/settings?tab=${t.id}`}
            className={[styles.tab, isActive ? styles.active : ""].join(" ")}
            aria-current={isActive ? "page" : undefined}
          >
            {t.icon}
            <span>{t.label}</span>
            {typeof count === "number" && count > 0 && (
              <span className={[styles.count, t.id === "requests" ? styles.countAlert : ""].join(" ")}>{count}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
