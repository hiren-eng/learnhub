import { redirect } from "next/navigation";
import { CommunitySidebar } from "@/components/community/CommunitySidebar";
import { getViewer, isStaff } from "@/lib/community-access";
import { getCommunity, getCommunityStats, getPendingRequests, getSpaces, getUnreadMessagesCount, touchLastSeen } from "@/lib/community";
import styles from "./layout.module.css";

export const dynamic = "force-dynamic";

const LEGACY_DEFAULT_ACCENT = "#bf4315";

export default async function CommunityLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?callbackUrl=/community");

  const [community, spaces, pending, stats, unreadMessages] = await Promise.all([
    getCommunity(),
    getSpaces(viewer),
    getPendingRequests(viewer),
    getCommunityStats(),
    getUnreadMessagesCount(viewer.id),
    touchLastSeen(viewer.id),
  ]);

  // Branding: a custom accent colour re-tints the member portal only (FRONTEND.md §12).
  // The pre-rebrand ember default is treated as "no override", so a stored copy
  // of it can't pin the portal to the old colour instead of --brand-rust.
  const customAccent =
    community.primaryColor && community.primaryColor.toLowerCase() !== LEGACY_DEFAULT_ACCENT
      ? community.primaryColor
      : null;
  const brandStyle = customAccent
    ? ({
        "--color-primary": customAccent,
        "--color-primary-dark": `color-mix(in srgb, ${customAccent} 85%, black)`,
        "--color-primary-light": `color-mix(in srgb, ${customAccent} 12%, var(--color-surface))`,
      } as React.CSSProperties)
    : undefined;

  return (
    <div className={styles.shell} style={brandStyle}>
      <div className={styles.inner}>
        <aside className={styles.sidebar}>
          <CommunitySidebar
            community={community}
            spaces={spaces}
            memberCount={stats.members}
            pendingCount={pending.length}
            unreadMessages={unreadMessages}
            isStaff={isStaff(viewer.role)}
          />
        </aside>
        <div className={styles.content}>{children}</div>
      </div>
    </div>
  );
}
