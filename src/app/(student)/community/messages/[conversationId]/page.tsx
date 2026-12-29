import { notFound, redirect } from "next/navigation";
import { ChatView } from "@/components/community/ChatView";
import { ConversationList } from "@/components/community/ConversationList";
import { getViewer } from "@/lib/community-access";
import { getConversation, getConversations } from "@/lib/community";
import styles from "../messages.module.css";

export const dynamic = "force-dynamic";

export default async function ConversationPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const viewer = await getViewer();
  const { conversationId } = await params;
  if (!viewer) redirect(`/login?callbackUrl=/community/messages/${conversationId}`);

  const [data, conversations] = await Promise.all([getConversation(conversationId, viewer.id), getConversations(viewer.id)]);
  if (!data) notFound();

  return (
    <>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Community</p>
        <h1 className={styles.title}>Messages</h1>
        <p className={styles.standfirst}>Private conversations with other members.</p>
        <div className={styles.rule} />
      </header>

      <div className={styles.wrap}>
        <div className={[styles.listCol, styles.hideOnMobile].join(" ")}>
          <ConversationList initial={conversations} activeId={conversationId} viewerId={viewer.id} />
        </div>
        <div className={styles.chatCol}>
          <ChatView conversation={data.conversation} initialMessages={data.messages} viewerId={viewer.id} />
        </div>
      </div>
    </>
  );
}
