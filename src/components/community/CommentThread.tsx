"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CornerDownRight, Heart, Loader2, MessageCircle, Pencil, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import type { CommentDTO } from "@/lib/community-types";
import { initials } from "@/lib/utils";
import { RoleBadge } from "./RoleBadge";
import { RichText } from "./RichText";
import { TimeAgo } from "./TimeAgo";
import { applyMentions, MentionTextarea, type Mention } from "./MentionTextarea";
import styles from "./CommentThread.module.css";

interface Props {
  postId: string;
  initial?: CommentDTO[];
  canModerate: boolean;
  onCountChange?: (delta: number) => void;
  autoFocus?: boolean;
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...init });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((json as { error?: string }).error ?? "Something went wrong.");
  return json as T;
}

export function CommentThread({ postId, initial, canModerate, onCountChange, autoFocus }: Props) {
  const [comments, setComments] = useState<CommentDTO[]>(initial ?? []);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [draftMentions, setDraftMentions] = useState<Mention[]>([]);
  const [posting, setPosting] = useState(false);
  const [replyTo, setReplyTo] = useState<string | null>(null);

  // Re-sync when the server hands us a fresh `initial` (derive during render, not in an effect).
  const [syncedInitial, setSyncedInitial] = useState(initial);
  if (initial !== syncedInitial) {
    setSyncedInitial(initial);
    if (initial) setComments(initial);
  }

  useEffect(() => {
    if (initial) return;
    let cancelled = false;
    api<CommentDTO[]>(`/api/community/posts/${postId}/comments`)
      .then((list) => { if (!cancelled) setComments(list); })
      .catch((e: Error) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [postId, initial]);

  const patchComment = (id: string, fn: (c: CommentDTO) => CommentDTO) =>
    setComments((prev) =>
      prev.map((c) => (c.id === id ? fn(c) : { ...c, replies: c.replies.map((r) => (r.id === id ? fn(r) : r)) }))
    );

  const removeComment = (id: string) =>
    setComments((prev) => prev.filter((c) => c.id !== id).map((c) => ({ ...c, replies: c.replies.filter((r) => r.id !== id) })));

  const submit = async (content: string, mentions: Mention[], parentId: string | null) => {
    const text = content.trim();
    if (!text) return;
    setPosting(true);
    setError(null);
    try {
      const created = await api<CommentDTO>(`/api/community/posts/${postId}/comments`, {
        method: "POST",
        body: JSON.stringify({ content: applyMentions(text, mentions), parentId }),
      });
      setComments((prev) => {
        if (created.parentId) {
          return prev.map((c) => (c.id === created.parentId ? { ...c, replies: [...c.replies, created] } : c));
        }
        return [...prev, created];
      });
      onCountChange?.(1);
      if (parentId) setReplyTo(null);
      else { setDraft(""); setDraftMentions([]); }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPosting(false);
    }
  };

  const total = comments.reduce((n, c) => n + 1 + c.replies.length, 0);

  return (
    <div className={styles.thread}>
      {loading ? (
        <p className={styles.muted}><Loader2 className={styles.spin} /> Loading comments…</p>
      ) : comments.length === 0 ? (
        <p className={styles.muted}><MessageCircle className={styles.mutedIcon} /> No comments yet — start the conversation.</p>
      ) : (
        <ul className={styles.list}>
          {comments.map((c) => (
            <li key={c.id} id={`comment-${c.id}`}>
              <CommentItem
                comment={c}
                canModerate={canModerate}
                onLike={patchComment}
                onEdited={patchComment}
                onDeleted={(id, removed) => { removeComment(id); onCountChange?.(-removed); }}
                onReply={() => setReplyTo(replyTo === c.id ? null : c.id)}
              />
              {c.replies.length > 0 && (
                <ul className={styles.replies}>
                  {c.replies.map((r) => (
                    <li key={r.id} id={`comment-${r.id}`}>
                      <CommentItem
                        comment={r}
                        isReply
                        canModerate={canModerate}
                        onLike={patchComment}
                        onEdited={patchComment}
                        onDeleted={(id, removed) => { removeComment(id); onCountChange?.(-removed); }}
                        onReply={() => setReplyTo(replyTo === r.id ? null : r.id)}
                      />
                    </li>
                  ))}
                </ul>
              )}
              {(replyTo === c.id || c.replies.some((r) => r.id === replyTo)) && (
                <ReplyBox
                  parentId={replyTo!}
                  replyingTo={replyTo === c.id ? c.author.name : c.replies.find((r) => r.id === replyTo)?.author.name ?? ""}
                  busy={posting}
                  onCancel={() => setReplyTo(null)}
                  onSubmit={(content, mentions) => submit(content, mentions, replyTo)}
                />
              )}
            </li>
          ))}
        </ul>
      )}

      {error && <p className={styles.error}>{error}</p>}

      <div className={styles.composer}>
        <MentionTextarea
          value={draft}
          onChange={(v, m) => { setDraft(v); setDraftMentions(m); }}
          placeholder={total ? "Write a comment… (@ to mention)" : "Be the first to comment… (@ to mention)"}
          minRows={1}
          autoFocus={autoFocus}
          onSubmitShortcut={() => submit(draft, draftMentions, null)}
          disabled={posting}
        />
        <Button size="sm" onClick={() => submit(draft, draftMentions, null)} disabled={posting || !draft.trim()}>
          {posting ? <Loader2 className={styles.spin} /> : null}
          Post
        </Button>
      </div>
    </div>
  );
}

function ReplyBox({ parentId, replyingTo, busy, onCancel, onSubmit }: { parentId: string; replyingTo: string; busy: boolean; onCancel: () => void; onSubmit: (content: string, mentions: Mention[]) => void }) {
  const [value, setValue] = useState("");
  const [mentions, setMentions] = useState<Mention[]>([]);
  return (
    <div className={styles.replyBox} key={parentId}>
      <CornerDownRight className={styles.replyIcon} />
      <div className={styles.replyMain}>
        <MentionTextarea
          value={value}
          onChange={(v, m) => { setValue(v); setMentions(m); }}
          placeholder={`Reply to ${replyingTo}…`}
          minRows={1}
          autoFocus
          onSubmitShortcut={() => onSubmit(value, mentions)}
          disabled={busy}
        />
        <div className={styles.replyActions}>
          <Button size="sm" variant="ghost" onClick={onCancel} disabled={busy}>Cancel</Button>
          <Button size="sm" onClick={() => onSubmit(value, mentions)} disabled={busy || !value.trim()}>Reply</Button>
        </div>
      </div>
    </div>
  );
}

function CommentItem({
  comment, isReply = false, canModerate, onLike, onEdited, onDeleted, onReply,
}: {
  comment: CommentDTO;
  isReply?: boolean;
  canModerate: boolean;
  onLike: (id: string, fn: (c: CommentDTO) => CommentDTO) => void;
  onEdited: (id: string, fn: (c: CommentDTO) => CommentDTO) => void;
  onDeleted: (id: string, removed: number) => void;
  onReply: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(comment.content);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const like = async () => {
    const prev = comment;
    onLike(comment.id, (c) => ({ ...c, viewerLiked: !c.viewerLiked, likesCount: c.likesCount + (c.viewerLiked ? -1 : 1) }));
    try {
      const json = await api<{ liked: boolean; likesCount: number }>(`/api/community/comments/${comment.id}/like`, { method: "POST" });
      onLike(comment.id, (c) => ({ ...c, viewerLiked: json.liked, likesCount: json.likesCount }));
    } catch {
      onLike(comment.id, () => prev);
    }
  };

  const saveEdit = async () => {
    const content = editValue.trim();
    if (!content) return;
    setBusy(true);
    setErr(null);
    try {
      const json = await api<{ content: string }>(`/api/community/comments/${comment.id}`, { method: "PATCH", body: JSON.stringify({ content }) });
      onEdited(comment.id, (c) => ({ ...c, content: json.content }));
      setEditing(false);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setErr(null);
    try {
      const json = await api<{ removed: number }>(`/api/community/comments/${comment.id}`, { method: "DELETE" });
      onDeleted(comment.id, json.removed ?? 1);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <article className={[styles.comment, isReply ? styles.commentReply : ""].filter(Boolean).join(" ")}>
      <Link href={`/community/members/${comment.author.id}`} className={styles.avatarLink}>
        <Avatar src={comment.author.image ?? undefined} initials={initials(comment.author.name)} size={isReply ? "sm" : "md"} />
      </Link>
      <div className={styles.body}>
        <div className={styles.bubble}>
          <div className={styles.meta}>
            <Link href={`/community/members/${comment.author.id}`} className={styles.author}>{comment.author.name}</Link>
            <RoleBadge role={comment.author.role} />
            <TimeAgo date={comment.createdAt} className={styles.time} />
          </div>
          {editing ? (
            <div className={styles.editBox}>
              <Textarea value={editValue} onChange={(e) => setEditValue(e.target.value)} className={styles.editArea} disabled={busy} />
              <div className={styles.replyActions}>
                <Button size="sm" variant="ghost" onClick={() => { setEditing(false); setEditValue(comment.content); }} disabled={busy}>Cancel</Button>
                <Button size="sm" onClick={saveEdit} disabled={busy || !editValue.trim()}>Save</Button>
              </div>
            </div>
          ) : (
            <RichText content={comment.content} className={styles.text} />
          )}
        </div>
        {confirming ? (
          <div className={styles.confirm}>
            <span>Delete this comment{comment.replies.length ? ` and ${comment.replies.length} ${comment.replies.length === 1 ? "reply" : "replies"}` : ""}?</span>
            <Button size="sm" variant="danger" onClick={remove} disabled={busy}>{busy ? <Loader2 className={styles.spin} /> : null}Delete</Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirming(false)} disabled={busy}>Cancel</Button>
          </div>
        ) : (
          <div className={styles.actions}>
            <button type="button" className={[styles.action, comment.viewerLiked ? styles.actionLiked : ""].join(" ")} onClick={like} aria-pressed={comment.viewerLiked}>
              <Heart fill={comment.viewerLiked ? "currentColor" : "none"} />
              {comment.likesCount > 0 ? comment.likesCount : "Like"}
            </button>
            <button type="button" className={styles.action} onClick={onReply}><MessageCircle />Reply</button>
            {comment.canEdit && !editing && (
              <button type="button" className={styles.action} onClick={() => setEditing(true)}><Pencil />Edit</button>
            )}
            {(comment.canEdit || canModerate || comment.canModerate) && (
              <button type="button" className={[styles.action, styles.actionDanger].join(" ")} onClick={() => setConfirming(true)}><Trash2 />Delete</button>
            )}
          </div>
        )}
        {err && <p className={styles.error}>{err}</p>}
      </div>
    </article>
  );
}
