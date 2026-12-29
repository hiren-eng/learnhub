"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2, Send } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { usePolling } from "@/hooks/usePolling";
import type { ConversationDTO, MessageDTO } from "@/lib/community-types";
import { initials } from "@/lib/utils";
import { timeAgo } from "@/lib/text";
import { isOnline } from "./ConversationList";
import { RoleBadge } from "./RoleBadge";
import styles from "./ChatView.module.css";

interface Props {
  conversation: ConversationDTO;
  initialMessages: MessageDTO[];
  viewerId: string;
}

function dayKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function dayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (dayKey(iso) === dayKey(today.toISOString())) return "Today";
  if (dayKey(iso) === dayKey(yesterday.toISOString())) return "Yesterday";
  return new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: d.getFullYear() === today.getFullYear() ? undefined : "numeric" }).format(d);
}

function clock(iso: string): string {
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

export function ChatView({ conversation, initialMessages, viewerId }: Props) {
  const [messages, setMessages] = useState<MessageDTO[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const nearBottomRef = useRef(true);
  const lastServerAtRef = useRef<string | null>(initialMessages.length ? initialMessages[initialMessages.length - 1].createdAt : null);

  const { other } = conversation;
  const online = isOnline(other.lastSeenAt);

  const scrollToBottom = useCallback((smooth = false) => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, []);

  useLayoutEffect(() => { scrollToBottom(false); }, [scrollToBottom]);

  const onScroll = () => {
    const el = listRef.current;
    if (!el) return;
    nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  const merge = useCallback((incoming: MessageDTO[]) => {
    if (incoming.length === 0) return;
    setMessages((prev) => {
      const seen = new Set(prev.map((m) => m.id));
      const fresh = incoming.filter((m) => !seen.has(m.id));
      if (fresh.length === 0) return prev;
      return [...prev, ...fresh].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    });
    const last = incoming[incoming.length - 1].createdAt;
    if (!lastServerAtRef.current || last > lastServerAtRef.current) lastServerAtRef.current = last;
  }, []);

  const poll = useCallback(async () => {
    try {
      const after = lastServerAtRef.current ? `?after=${encodeURIComponent(lastServerAtRef.current)}` : "";
      const res = await fetch(`/api/community/conversations/${conversation.id}/messages${after}`, { cache: "no-store" });
      if (!res.ok) return;
      const json: { messages: MessageDTO[] } = await res.json();
      merge(json.messages);
    } catch {
      /* offline */
    }
  }, [conversation.id, merge]);

  usePolling(poll, 4_000);

  useEffect(() => {
    if (nearBottomRef.current) scrollToBottom(true);
  }, [messages, scrollToBottom]);

  const autoGrow = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(160, el.scrollHeight)}px`;
  };

  const send = async () => {
    const content = draft.trim();
    if (!content || sending) return;
    setSending(true);
    setError(null);
    const tempId = `temp-${Date.now()}`;
    const optimistic: MessageDTO = { id: tempId, conversationId: conversation.id, senderId: viewerId, content, mediaUrl: null, createdAt: new Date().toISOString() };
    setMessages((prev) => [...prev, optimistic]);
    setDraft("");
    nearBottomRef.current = true;
    requestAnimationFrame(autoGrow);
    try {
      const res = await fetch(`/api/community/conversations/${conversation.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Message not sent.");
      const saved = json as MessageDTO;
      setMessages((prev) => prev.map((m) => (m.id === tempId ? saved : m)));
      if (!lastServerAtRef.current || saved.createdAt > lastServerAtRef.current) lastServerAtRef.current = saved.createdAt;
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setDraft(content);
      setError((err as Error).message);
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  };

  const rendered = messages.map((m, i) => {
    const prev = messages[i - 1];
    const showDay = !prev || dayKey(prev.createdAt) !== dayKey(m.createdAt);
    const grouped =
      !showDay && !!prev && prev.senderId === m.senderId &&
      new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() < 3 * 60 * 1000;
    return { m, showDay, grouped };
  });

  return (
    <div className={styles.chat}>
      <header className={styles.head}>
        <Link href="/community/messages" className={styles.back} aria-label="All messages"><ArrowLeft /></Link>
        <Link href={`/community/members/${other.id}`} className={styles.person}>
          <span className={styles.avatarWrap}>
            <Avatar src={other.image ?? undefined} initials={initials(other.name)} size="md" />
            {online && <span className={styles.online} />}
          </span>
          <span className={styles.personText}>
            <span className={styles.personName}>{other.name} <RoleBadge role={other.role} /></span>
            <span className={styles.personMeta}>
              {online ? "Online now" : other.lastSeenAt ? `Last seen ${timeAgo(other.lastSeenAt)}` : "Offline"}
            </span>
          </span>
        </Link>
      </header>

      <div className={styles.list} ref={listRef} onScroll={onScroll}>
        {messages.length === 0 && (
          <p className={styles.intro}>This is the start of your conversation with {other.name}.</p>
        )}
        {rendered.map(({ m, showDay, grouped }) => {
          const mine = m.senderId === viewerId;
          return (
            <div key={m.id}>
              {showDay && <div className={styles.day}><span>{dayLabel(m.createdAt)}</span></div>}
              <div className={[styles.msgRow, mine ? styles.mine : styles.theirs, grouped ? styles.grouped : ""].join(" ")}>
                {!mine && !grouped ? (
                  <Avatar src={other.image ?? undefined} initials={initials(other.name)} size="sm" className={styles.msgAvatar} />
                ) : (
                  !mine && <span className={styles.msgAvatarSpacer} />
                )}
                <div className={[styles.bubble, m.id.startsWith("temp-") ? styles.pending : ""].join(" ")} tabIndex={0}>
                  <span className={styles.bubbleText}>{m.content}</span>
                  <span className={styles.stamp}>{clock(m.createdAt)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className={styles.composer}>
        {error && <p className={styles.error}>{error}</p>}
        <div className={styles.composerRow}>
          <textarea
            ref={textareaRef}
            className={styles.textarea}
            placeholder={`Message ${other.name}…`}
            value={draft}
            rows={1}
            onChange={(e) => { setDraft(e.target.value); autoGrow(); }}
            onKeyDown={onKeyDown}
            aria-label="Message"
          />
          <button type="button" className={styles.sendBtn} onClick={send} disabled={!draft.trim() || sending} aria-label="Send">
            {sending ? <Loader2 className={styles.spin} /> : <Send />}
          </button>
        </div>
        <p className={styles.hint}>Enter to send · Shift + Enter for a new line</p>
      </div>
    </div>
  );
}
