"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BarChart2, ChevronDown, Film, ImagePlus, Loader2, Lock, Plus, Type, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { SpaceDTO } from "@/lib/community-types";
import { initials } from "@/lib/utils";
import { applyMentions, MentionTextarea, type Mention } from "./MentionTextarea";
import styles from "./PostComposer.module.css";

interface Props {
  spaces: SpaceDTO[];
  defaultSpaceId?: string | null;
  lessonId?: string | null;
  viewer: { name: string; image: string | null };
  compact?: boolean;
  placeholder?: string;
}

interface Attachment {
  id: string;
  url: string | null;
  type: "image" | "video";
  name: string;
  preview: string | null;
  uploading: boolean;
  error?: string;
}

const SPACE_KEY = "lh.composer.space";
const MAX_MEDIA = 6;

export function PostComposer({ spaces, defaultSpaceId, lessonId, viewer, compact = false, placeholder }: Props) {
  const router = useRouter();
  const postable = useMemo(() => spaces.filter((s) => s.canPost), [spaces]);
  const [spaceId, setSpaceId] = useState<string>(() => {
    if (defaultSpaceId && postable.some((s) => s.id === defaultSpaceId)) return defaultSpaceId;
    return postable[0]?.id ?? "";
  });
  const [expanded, setExpanded] = useState(false);
  const [title, setTitle] = useState("");
  const [showTitle, setShowTitle] = useState(false);
  const [content, setContent] = useState("");
  const [mentions, setMentions] = useState<Mention[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [poll, setPoll] = useState<{ question: string; options: string[]; closesAt: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Remember the last-used space (only when the caller didn't pin one).
  useEffect(() => {
    if (defaultSpaceId || lessonId) return;
    try {
      const saved = localStorage.getItem(SPACE_KEY);
      if (saved && postable.some((s) => s.id === saved)) setSpaceId(saved);
    } catch { /* ignore */ }
  }, [defaultSpaceId, lessonId, postable]);

  useEffect(() => {
    if (!spaceId || defaultSpaceId || lessonId) return;
    try { localStorage.setItem(SPACE_KEY, spaceId); } catch { /* ignore */ }
  }, [spaceId, defaultSpaceId, lessonId]);

  const canPostAnywhere = !!lessonId || postable.length > 0;
  const selectedSpace = postable.find((s) => s.id === spaceId) ?? null;
  const uploading = attachments.some((a) => a.uploading);
  const pollValid = !poll || poll.options.filter((o) => o.trim()).length >= 2;
  const canSubmit = content.trim().length > 0 && !submitting && !uploading && pollValid && canPostAnywhere;

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const room = MAX_MEDIA - attachments.length;
    const list = Array.from(files).slice(0, Math.max(0, room));
    if (list.length === 0) return;
    setExpanded(true);
    const staged: Attachment[] = list.map((f) => ({
      id: `${f.name}-${f.size}-${Math.random().toString(36).slice(2, 8)}`,
      url: null,
      type: f.type.startsWith("video/") ? "video" : "image",
      name: f.name,
      preview: f.type.startsWith("image/") ? URL.createObjectURL(f) : null,
      uploading: true,
    }));
    setAttachments((prev) => [...prev, ...staged]);
    await Promise.all(
      list.map(async (file, i) => {
        const id = staged[i].id;
        try {
          const form = new FormData();
          form.append("file", file);
          const res = await fetch("/api/community/upload", { method: "POST", body: form });
          const json = await res.json();
          if (!res.ok) throw new Error(json.error ?? "Upload failed.");
          setAttachments((prev) => prev.map((a) => (a.id === id ? { ...a, url: json.url, type: json.type, uploading: false } : a)));
        } catch (e) {
          setAttachments((prev) => prev.map((a) => (a.id === id ? { ...a, uploading: false, error: (e as Error).message } : a)));
        }
      })
    );
    if (fileRef.current) fileRef.current.value = "";
  };

  const removeAttachment = (id: string) => setAttachments((prev) => prev.filter((a) => a.id !== id));

  const reset = () => {
    setTitle(""); setShowTitle(false); setContent(""); setMentions([]); setAttachments([]); setPoll(null); setError(null); setExpanded(false);
  };

  const submit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      const body = {
        ...(lessonId ? { lessonId } : { spaceId: spaceId || undefined }),
        title: showTitle && title.trim() ? title.trim() : null,
        content: applyMentions(content.trim(), mentions),
        mediaUrls: attachments.filter((a) => a.url).map((a) => a.url as string),
        poll: poll
          ? {
              question: poll.question.trim() || null,
              options: poll.options.map((o) => o.trim()).filter(Boolean),
              closesAt: poll.closesAt ? new Date(poll.closesAt).toISOString() : null,
            }
          : null,
      };
      const res = await fetch("/api/community/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Could not publish your post.");
      reset();
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!canPostAnywhere) {
    return (
      <div className={[styles.card, styles.disabledCard].join(" ")}>
        <Lock className={styles.disabledIcon} />
        <div>
          <p className={styles.disabledTitle}>You can&apos;t post yet</p>
          <p className={styles.disabledHint}>Join a space to start posting — public spaces open instantly, private ones need approval.</p>
        </div>
      </div>
    );
  }

  const isOpen = expanded || content.length > 0 || attachments.length > 0 || poll !== null || showTitle;

  return (
    <div className={[styles.card, compact ? styles.compact : "", isOpen ? styles.open : ""].filter(Boolean).join(" ")}>
      <div className={styles.row}>
        <Avatar src={viewer.image ?? undefined} initials={initials(viewer.name)} size={compact ? "sm" : "md"} />
        <div className={styles.main}>
          {isOpen && showTitle && (
            <Input
              className={styles.titleInput}
              placeholder="Add a title"
              value={title}
              maxLength={160}
              onChange={(e) => setTitle(e.target.value)}
              disabled={submitting}
            />
          )}
          <MentionTextarea
            value={content}
            onChange={(v, m) => { setContent(v); setMentions(m); }}
            placeholder={placeholder ?? (lessonId ? "Ask a question or share a takeaway from this lesson…" : `Share what you're working on${selectedSpace ? ` in ${selectedSpace.name}` : ""}…`)}
            minRows={isOpen ? 3 : 1}
            className={styles.textarea}
            onFocus={() => setExpanded(true)}
            onSubmitShortcut={submit}
            enterToSubmit={false}
            disabled={submitting}
          />

          {attachments.length > 0 && (
            <ul className={styles.attachments}>
              {attachments.map((a) => (
                <li key={a.id} className={[styles.attachment, a.error ? styles.attachmentError : ""].join(" ")} title={a.error ?? a.name}>
                  {a.type === "image" && (a.preview || a.url) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.preview ?? a.url ?? ""} alt="" className={styles.attachmentImg} />
                  ) : (
                    <span className={styles.attachmentVideo}><Film /><span>{a.name}</span></span>
                  )}
                  {a.uploading && <span className={styles.attachmentOverlay}><Loader2 className={styles.spin} /></span>}
                  {a.error && <span className={styles.attachmentOverlay}>Failed</span>}
                  <button type="button" className={styles.attachmentRemove} aria-label="Remove attachment" onClick={() => removeAttachment(a.id)}><X /></button>
                </li>
              ))}
            </ul>
          )}

          {poll && (
            <div className={styles.poll}>
              <div className={styles.pollHead}>
                <span className={styles.pollTitle}><BarChart2 />Poll</span>
                <button type="button" className={styles.pollRemove} onClick={() => setPoll(null)} aria-label="Remove poll"><X /></button>
              </div>
              <Input
                placeholder="Question (optional — defaults to your post)"
                value={poll.question}
                maxLength={200}
                onChange={(e) => setPoll({ ...poll, question: e.target.value })}
              />
              <div className={styles.pollOptions}>
                {poll.options.map((opt, i) => (
                  <div key={i} className={styles.pollOption}>
                    <Input
                      placeholder={`Option ${i + 1}`}
                      value={opt}
                      maxLength={80}
                      onChange={(e) => setPoll({ ...poll, options: poll.options.map((o, j) => (j === i ? e.target.value : o)) })}
                    />
                    {poll.options.length > 2 && (
                      <button type="button" className={styles.pollOptionRemove} aria-label="Remove option" onClick={() => setPoll({ ...poll, options: poll.options.filter((_, j) => j !== i) })}><X /></button>
                    )}
                  </div>
                ))}
              </div>
              <div className={styles.pollFoot}>
                {poll.options.length < 6 && (
                  <button type="button" className={styles.pollAdd} onClick={() => setPoll({ ...poll, options: [...poll.options, ""] })}><Plus />Add option</button>
                )}
                <label className={styles.pollCloses}>
                  <span>Closes</span>
                  <input type="datetime-local" value={poll.closesAt} onChange={(e) => setPoll({ ...poll, closesAt: e.target.value })} className={styles.pollDate} />
                </label>
              </div>
            </div>
          )}

          {error && <p className={styles.error}>{error}</p>}

          {isOpen && (
            <div className={styles.toolbar}>
              <div className={styles.tools}>
                <button type="button" className={styles.tool} title="Add image or video" onClick={() => fileRef.current?.click()} disabled={attachments.length >= MAX_MEDIA || submitting}>
                  <ImagePlus /><span>Media</span>
                </button>
                <button type="button" className={[styles.tool, poll ? styles.toolActive : ""].join(" ")} title="Add a poll" onClick={() => setPoll(poll ? null : { question: "", options: ["", ""], closesAt: "" })} disabled={submitting}>
                  <BarChart2 /><span>Poll</span>
                </button>
                {!compact && (
                  <button type="button" className={[styles.tool, showTitle ? styles.toolActive : ""].join(" ")} title="Add a title" onClick={() => setShowTitle((v) => !v)} disabled={submitting}>
                    <Type /><span>Title</span>
                  </button>
                )}
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/gif,image/webp,image/avif,video/mp4,video/webm,video/quicktime" multiple hidden onChange={(e) => addFiles(e.target.files)} />
              </div>
              <div className={styles.submitRow}>
                {!lessonId && postable.length > 1 && (
                  <label className={styles.spaceSelect}>
                    <span className={styles.spaceDot} style={selectedSpace?.color ? { background: selectedSpace.color } : undefined} />
                    <select value={spaceId} onChange={(e) => setSpaceId(e.target.value)} aria-label="Post in space" disabled={submitting}>
                      {postable.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}{s.isLocked ? " (moderators)" : ""}</option>
                      ))}
                    </select>
                    <ChevronDown className={styles.spaceChevron} />
                  </label>
                )}
                {(content.length > 0 || attachments.length > 0 || poll || showTitle) && (
                  <Button variant="ghost" size="sm" onClick={reset} disabled={submitting}>Discard</Button>
                )}
                <Button onClick={submit} disabled={!canSubmit} size={compact ? "sm" : "md"}>
                  {submitting && <Loader2 className={styles.spin} />}
                  {submitting ? "Publishing…" : uploading ? "Uploading…" : "Publish"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
