import { redirect } from "next/navigation";
import { NotificationList } from "@/components/community/NotificationList";
import { getViewer } from "@/lib/community-access";
import { getNotifications } from "@/lib/community";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export const metadata = { title: "Notifications — LearnHub Community" };

export default async function NotificationsPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?callbackUrl=/community/notifications");
  const notifications = await getNotifications(viewer.id, 50);
  return (
    <div className={styles.page}>
      <NotificationList initial={notifications} />
    </div>
  );
}
