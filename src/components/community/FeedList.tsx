"use client";

import { useState } from "react";
import { Loader2, MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { FeedFilter, FeedPage, PostDTO } from "@/lib/community-types";
import { EmptyState } from "./EmptyState";
import { PostCard } from "./PostCard";
import styles from "./FeedList.module.css";

interface Props {
  initial: FeedPage;
  params: { spaceId?: string; tag?: string; filter?: FeedFilter; authorId?: string; lessonId?: string };
  emptyTitle?: string;
  emptyHint?: string;
}

export function FeedList({ initial, params, emptyTitle = "No posts yet", emptyHint = "Be the first to share something with the community." }: Props) {
  const [posts, setPosts] = useState<PostDTO[]>(initial.posts);
  const [nextCursor, setNextCursor] = useState<number | null>(initial.nextCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Re-sync when the server component passes a fresh page (after router.refresh()).
  const [syncedInitial, setSyncedInitial] = useState(initial);
  if (initial !== syncedInitial) {
    setSyncedInitial(initial);
    setPosts(initial.posts);
    setNextCursor(initial.nextCursor);
  }

  const loadMore = async () => {
    if (nextCursor === null || loading) return;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      qs.set("cursor", String(nextCursor));
      for (const [k, v] of Object.entries(params)) if (v) qs.set(k, String(v));
      const res = await fetch(`/api/community/posts?${qs.toString()}`);
      const json = (await res.json()) as FeedPage & { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Could not load more posts.");
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...json.posts.filter((p) => !seen.has(p.id))];
      });
      setNextCursor(json.nextCursor);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (posts.length === 0) {
    return <EmptyState icon={<MessageSquareText />} title={emptyTitle} hint={emptyHint} />;
  }

  return (
    <div className={styles.list}>
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          onDeleted={(id) => setPosts((prev) => prev.filter((p) => p.id !== id))}
          onUpdated={(next) => setPosts((prev) => prev.map((p) => (p.id === next.id ? next : p)))}
        />
      ))}
      {error && <p className={styles.error}>{error}</p>}
      {nextCursor !== null && (
        <div className={styles.more}>
          <Button variant="outline" onClick={loadMore} disabled={loading}>
            {loading && <Loader2 className={styles.spin} />}
            {loading ? "Loading…" : "Load more posts"}
          </Button>
        </div>
      )}
    </div>
  );
}
