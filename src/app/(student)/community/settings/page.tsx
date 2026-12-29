import { redirect } from "next/navigation";
import { getViewer, isStaff } from "@/lib/community-access";
import { getCommunity, getPendingRequests, getSpaces } from "@/lib/community";
import { SettingsTabs, type SettingsTab } from "./SettingsTabs";
import { BrandingForm } from "./BrandingForm";
import { SpacesManager } from "./SpacesManager";
import { RequestsPanel } from "./RequestsPanel";
import { LinksEditor } from "./LinksEditor";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export const metadata = { title: "Community settings — LearnHub" };

const TABS: SettingsTab[] = ["branding", "spaces", "requests", "links"];

export default async function CommunitySettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; new?: string; edit?: string }>;
}) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?callbackUrl=/community/settings");
  if (!isStaff(viewer.role)) redirect("/community");

  const sp = await searchParams;
  const tab: SettingsTab = TABS.includes(sp.tab as SettingsTab) ? (sp.tab as SettingsTab) : "branding";

  const [community, spaces, pending] = await Promise.all([getCommunity(), getSpaces(viewer), getPendingRequests(viewer)]);

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <p className={styles.eyebrow}>Community</p>
        <h1 className={styles.title}>Settings</h1>
        <p className={styles.subtitle}>Branding, spaces, membership requests and sidebar links for {community.name}.</p>
      </header>

      <SettingsTabs active={tab} counts={{ spaces: spaces.length, requests: pending.length, links: community.sidebarLinks.length }} />

      <section className={styles.panel} aria-live="polite">
        {tab === "branding" && <BrandingForm community={community} />}
        {tab === "spaces" && <SpacesManager spaces={spaces} openNew={sp.new === "1"} editId={sp.edit ?? null} />}
        {tab === "requests" && <RequestsPanel initial={pending} />}
        {tab === "links" && <LinksEditor links={community.sidebarLinks} />}
      </section>
    </div>
  );
}
