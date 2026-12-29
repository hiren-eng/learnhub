import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/community/EmptyState";
import { MemberCard } from "@/components/community/MemberCard";
import { PostCard } from "@/components/community/PostCard";
import { getViewer } from "@/lib/community-access";
import { searchCommunity } from "@/lib/community";
import { SearchBox } from "./SearchBox";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return { title: q ? `“${q}” — Search — LearnHub Community` : "Search — LearnHub Community" };
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");

  const { q: raw } = await searchParams;
  const q = (raw ?? "").trim();
  const results = q.length >= 2 ? await searchCommunity(q, viewer) : null;
  const total = results ? results.posts.length + results.members.length + results.spaces.length + results.courses.length : 0;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Search</p>
        <h1 className={styles.title}>Find anything here</h1>
      </header>

      <SearchBox initial={q} />

      {!q && (
        <EmptyState icon={<Search />} title="Start typing to search" hint="Try a topic (“react”), a hashtag (“#wins”), a member's name or a course title." compact />
      )}

      {q && q.length < 2 && (
        <EmptyState icon={<Search />} title="Type at least 2 characters" compact />
      )}

      {results && total === 0 && (
        <EmptyState
          icon={<Search />}
          title={`No results for “${q}”`}
          hint="Check the spelling, try fewer words, or search for a hashtag or member name."
        />
      )}

      {results && total > 0 && (
        <>
          <p className={styles.summary}>
            <strong>{total}</strong> {total === 1 ? "result" : "results"} for <strong>“{q}”</strong>
          </p>

          <nav className={styles.jump} aria-label="Result groups">
            {results.posts.length > 0 && <a href="#posts" className={styles.jumpItem}>Posts <span>{results.posts.length}</span></a>}
            {results.members.length > 0 && <a href="#members" className={styles.jumpItem}>Members <span>{results.members.length}</span></a>}
            {results.spaces.length > 0 && <a href="#spaces" className={styles.jumpItem}>Spaces <span>{results.spaces.length}</span></a>}
            {results.courses.length > 0 && <a href="#courses" className={styles.jumpItem}>Courses <span>{results.courses.length}</span></a>}
          </nav>

          {results.members.length > 0 && (
            <section id="members" className={styles.group}>
              <h2 className={styles.groupTitle}>Members <span className={styles.groupCount}>{results.members.length}</span></h2>
              <div className={styles.ruled}>
                {results.members.map((m) => <MemberCard key={m.id} member={m} viewerId={viewer.id} compact />)}
              </div>
              <Link href={`/community/members?q=${encodeURIComponent(q)}`} className={styles.moreLink}>Search all members →</Link>
            </section>
          )}

          {results.spaces.length > 0 && (
            <section id="spaces" className={styles.group}>
              <h2 className={styles.groupTitle}>Spaces <span className={styles.groupCount}>{results.spaces.length}</span></h2>
              <div className={styles.ruled}>
                {results.spaces.map((s) => (
                  <Link key={s.id} href={`/community/space/${s.slug}`} className={styles.spaceRow}>
                    <span className={styles.spaceDot} style={s.color ? { background: s.color } : undefined} aria-hidden="true" />
                    <span className={styles.spaceBody}>
                      <span className={styles.spaceNameRow}>
                        <span className={styles.spaceName}>{s.name}</span>
                        {s.privacy !== "PUBLIC" && <Lock className={styles.spaceLock} aria-label={s.privacy === "PRIVATE" ? "Private" : "Secret"} />}
                      </span>
                      {s.description && <span className={styles.spaceDesc}>{s.description}</span>}
                    </span>
                    <span className={styles.spaceMeta}>{s.memberCount} members · {s.postCount} posts</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results.courses.length > 0 && (
            <section id="courses" className={styles.group}>
              <h2 className={styles.groupTitle}>Courses <span className={styles.groupCount}>{results.courses.length}</span></h2>
              <div className={styles.ruled}>
                {results.courses.map((c) => (
                  <Link key={c.id} href={`/courses/${c.slug}`} className={styles.courseRow}>
                    <span className={styles.courseBody}>
                      <span className={styles.courseTitle}>{c.title}</span>
                      {c.description && <span className={styles.courseDesc}>{c.description}</span>}
                    </span>
                    {c.category && <Badge variant="outline">{c.category}</Badge>}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results.posts.length > 0 && (
            <section id="posts" className={styles.group}>
              <h2 className={styles.groupTitle}>Posts <span className={styles.groupCount}>{results.posts.length}</span></h2>
              <div className={styles.postList}>
                {results.posts.map((p) => <PostCard key={p.id} post={p} />)}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
