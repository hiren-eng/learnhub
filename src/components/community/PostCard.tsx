"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bookmark, Check, Link2, Loader2, MessageCircle, MoreHorizontal, Pencil, Pin, PinOff, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { TopicChips } from "@/components/TopicChips";
import type { CommentDTO, PostDTO } from "@/lib/community-types";
import { initials } from "@/lib/utils";
import { CommentThread } from "./CommentThread";
import { MediaGrid } from "./MediaGrid";
import { PollWidget } from "./PollWidget";
import { ReactionButton, type ReactionState } from "./ReactionButton";
import { RichText } from "./RichText";
import { RoleBadge } from "./RoleBadge";
import { TimeAgo } from "./TimeAgo";
import styles from "./PostCard.module.css";

interface Props {
  post: PostDTO;
  detail?: boolean;
  initialComments?: CommentDTO[];
  onDeleted?: (id: string) => void;
  onUpdated?: (post: PostDTO) => void;
}

const LONG_CONTENT = (content: string) => content.length > 420 || content.split("\n").length > 6;

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...init });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((json as { error?: string }).error ?? "Something went wrong.");
  return json as T;
}

export function PostCard({ post: initial, detail = false, initialComments, onDeleted, onUpdated }: Props) {
  const [post, setPost] = useState(initial);
  const [commentsOpen, setCommentsOpen] = useState(detail);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(initial.title ?? "");
  const [editContent, setEditContent] = useState(initial.content);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [gone, setGone] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Re-sync from the parent (feed list / server refresh) without an effect.
  const [syncedInitial, setSyncedInitial] = useState(initial);
  if (initial !== syncedInitial) {
    setSyncedInitial(initial);
    setPost(initial);
  }

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [menuOpen]);

  const update = (next: PostDTO) => { setPost(next); onUpdated?.(next); };

  const toggleBookmark = async () => {
    const prev = post;
    update({ ...post, viewerBookmarked: !post.viewerBookmarked });
    try {
      const json = await api<{ bookmarked: boolean }>(`/api/community/posts/${post.id}/bookmark`, { method: "POST" });
      update({ ...post, viewerBookmarked: json.bookmarked });
    } catch {
      update(prev);
    }
  };

  const share = async () => {
    const url = `${window.location.origin}/community/post/${post.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy this link", url);
    }
  };

  const togglePin = async () => {
    setMenuOpen(false);
    setBusy(true);
    setError(null);
    try {
      const json = await api<PostDTO>(`/api/community/posts/${post.id}`, { method: "PATCH", body: JSON.stringify({ isPinned: !post.isPinned }) });
      update(json);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const saveEdit = async () => {
    const content = editContent.trim();
    if (!content) return;
    setBusy(true);
    setError(null);
    try {
      const json = await api<PostDTO>(`/api/community/posts/${post.id}`, {
        method: "PATCH",
        body: JSON.stringify({ title: editTitle.trim() || null, content }),
      });
      update(json);
      setEditing(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/community/posts/${post.id}`, { method: "DELETE" });
      setGone(true);
      onDeleted?.(post.id);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
      setConfirmDelete(false);
    }
  };

  if (gone) return null;

  const showMenu = post.canEdit || post.canModerate;
  const clamp = !detail && LONG_CONTENT(post.content);
  const edited = post.updatedAt !== post.createdAt &&
    new Date(post.updatedAt).getTime() - new Date(post.createdAt).getTime() > 60000;

  return (
    <article
      className={[styles.card, detail ? styles.detail : styles.row, post.isPinned ? styles.pinned : ""].filter(Boolean).join(" ")}
      id={`post-${post.id}`}
    >
      <Link href={`/community/members/${post.author.id}`} className={styles.gutter} tabIndex={-1} aria-hidden>
        <Avatar src={post.author.image ?? undefined} initials={initials(post.author.name)} size={detail ? "lg" : "md"} />
      </Link>

      <div className={styles.main}>
        {post.isPinned && (
          <p className={styles.pinnedFlag}><Pin />Pinned</p>
        )}

        <div className={styles.meta}>
          <Link href={`/community/members/${post.author.id}`} className={styles.author}>{post.author.name}</Link>
          <RoleBadge role={post.author.role} />
          {post.space && (
            <>
              <span className={styles.sep}>·</span>
              <Link href={`/community/space/${post.space.slug}`} className={styles.space}>
                <span className={styles.dot} style={post.space.color ? { background: post.space.color } : undefined} />
                {post.space.name}
              </Link>
            </>
          )}
          <span className={styles.sep}>·</span>
          {detail ? (
            <TimeAgo date={post.createdAt} className={styles.time} />
          ) : (
            <Link href={`/community/post/${post.id}`} className={styles.timeLink}>
              <TimeAgo date={post.createdAt} className={styles.time} />
            </Link>
          )}
          {edited && <><span className={styles.sep}>·</span><span className={styles.time}>edited</span></>}

          {showMenu && (
            <div className={styles.menuWrap} ref={menuRef}>
              <button type="button" className={styles.menuBtn} aria-label="Post options" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
                <MoreHorizontal />
              </button>
              {menuOpen && (
                <div className={styles.menu} role="menu">
                  {post.canEdit && (
                    <button type="button" role="menuitem" className={styles.menuItem} onClick={() => { setMenuOpen(false); setEditing(true); setEditTitle(post.title ?? ""); setEditContent(post.content); }}>
                      <Pencil />Edit post
                    </button>
                  )}
                  {post.canModerate && (
                    <button type="button" role="menuitem" className={styles.menuItem} onClick={togglePin} disabled={busy}>
                      {post.isPinned ? <><PinOff />Unpin</> : <><Pin />Pin to top</>}
                    </button>
                  )}
                  {(post.canEdit || post.canModerate) && (
                    <button type="button" role="menuitem" className={[styles.menuItem, styles.menuDanger].join(" ")} onClick={() => { setMenuOpen(false); setConfirmDelete(true); }}>
                      <Trash2 />Delete
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {confirmDelete && (
          <div className={styles.confirmBar}>
            <span>Delete this post? This can&apos;t be undone.</span>
            <div className={styles.confirmActions}>
              <Button size="sm" variant="danger" onClick={remove} disabled={busy}>{busy && <Loader2 className={styles.spin} />}Delete</Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)} disabled={busy}>Cancel</Button>
            </div>
          </div>
        )}

        {editing ? (
          <div className={styles.editBox}>
            <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} placeholder="Title (optional)" maxLength={160} disabled={busy} />
            <Textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} className={styles.editArea} disabled={busy} />
            <div className={styles.editActions}>
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)} disabled={busy}>Cancel</Button>
              <Button size="sm" onClick={saveEdit} disabled={busy || !editContent.trim()}>{busy && <Loader2 className={styles.spin} />}Save changes</Button>
            </div>
          </div>
        ) : (
          <>
            {post.title && (
              detail ? <h1 className={styles.titleDetail}>{post.title}</h1> : (
                <h2 className={styles.title}><Link href={`/community/post/${post.id}`}>{post.title}</Link></h2>
              )
            )}
            <RichText content={post.content} clamp={clamp} />
            {clamp && <Link href={`/community/post/${post.id}`} className={styles.readMore}>Continue reading</Link>}
          </>
        )}

        {post.mediaUrls.length > 0 && <MediaGrid urls={post.mediaUrls} className={styles.media} />}
        {post.poll && <PollWidget poll={post.poll} onChange={(poll) => update({ ...post, poll })} />}

        {/* Related-course chips: a post tagged #geo links to the GEO course.
            Same control as the course cards and the webinar rows — one shared
            taxonomy, not three (feedback §1). */}
        {post.topics.length > 0 && (
          <TopicChips topics={post.topics} showCourseLabel className={styles.topics} />
        )}
        {error && <p className={styles.error}>{error}</p>}

        <footer className={styles.actions}>
          <ReactionButton
            postId={post.id}
            reactions={post.reactions}
            viewerReaction={post.viewerReaction}
            reactionsCount={post.reactionsCount}
            onChange={(r: ReactionState) => update({ ...post, ...r })}
          />
          <button
            type="button"
            className={[styles.action, commentsOpen && !detail ? styles.actionOn : ""].join(" ")}
            onClick={() => {
              if (detail) document.getElementById(`comments-${post.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
              else setCommentsOpen((o) => !o);
            }}
            aria-expanded={commentsOpen}
          >
            <MessageCircle />
            {post.commentsCount > 0 ? (
              <><span className={styles.count}>{post.commentsCount}</span><span className={styles.actionLabel}>{post.commentsCount === 1 ? "comment" : "comments"}</span></>
            ) : (
              <span className={styles.actionLabel}>Comment</span>
            )}
          </button>
          <div className={styles.spacer} />
          <button type="button" className={[styles.action, post.viewerBookmarked ? styles.actionOn : ""].join(" ")} onClick={toggleBookmark} aria-pressed={post.viewerBookmarked} title={post.viewerBookmarked ? "Remove bookmark" : "Save for later"}>
            <Bookmark fill={post.viewerBookmarked ? "currentColor" : "none"} />
            <span className={styles.actionLabel}>{post.viewerBookmarked ? "Saved" : "Save"}</span>
          </button>
          <button type="button" className={styles.action} onClick={share} title="Copy link to this post">
            {copied ? <Check /> : <Link2 />}
            <span className={styles.actionLabel}>{copied ? "Copied" : "Share"}</span>
          </button>
        </footer>

        {commentsOpen && (
          <section className={styles.comments} id={`comments-${post.id}`} aria-label="Comments">
            {detail && (
              <p className={styles.commentsHead}>
                {post.commentsCount > 0 ? `${post.commentsCount} ${post.commentsCount === 1 ? "comment" : "comments"}` : "Comments"}
              </p>
            )}
            <CommentThread
              postId={post.id}
              initial={detail ? initialComments : undefined}
              canModerate={post.canModerate}
              autoFocus={!detail}
              onCountChange={(delta) => update({ ...post, commentsCount: Math.max(0, post.commentsCount + delta) })}
            />
          </section>
        )}
      </div>
    </article>
  );
}
