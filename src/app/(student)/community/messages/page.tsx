import { redirect } from "next/navigation";
import { MessageSquare } from "lucide-react";
import { ConversationList } from "@/components/community/ConversationList";
import { getViewer } from "@/lib/community-access";
import { getConversations } from "@/lib/community";
import { NewMessageButton } from "./NewMessageButton";
import styles from "./messages.module.css";

export const dynamic = "force-dynamic";

export const metadata = { title: "Messages — LearnHub Community" };

export default async function MessagesPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?callbackUrl=/community/messages");
  const conversations = await getConversations(viewer.id);

  return (
    <>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Community</p>
        <h1 className={styles.title}>Messages</h1>
        <p className={styles.standfirst}>Private conversations with other members.</p>
        <div className={styles.rule} />
      </header>

      <div className={styles.wrap}>
        <div className={styles.listCol}>
          <ConversationList initial={conversations} viewerId={viewer.id} />
        </div>
        <div className={[styles.chatCol, styles.hideOnMobile].join(" ")}>
          <div className={styles.placeholder}>
            <div className={styles.placeholderBox}>
              <div className={styles.placeholderIcon}><MessageSquare /></div>
              <p className={styles.placeholderTitle}>Pick a conversation</p>
              <p className={styles.placeholderHint}>
                Choose a thread on the left, or start a new private conversation with any member.
              </p>
              <div className={styles.placeholderAction}>
                <NewMessageButton />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
