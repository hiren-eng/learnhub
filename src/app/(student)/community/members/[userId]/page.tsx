import Link from "next/link";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { BookOpen, Globe, MapPin, MessageSquare, PenLine } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Progress } from "@/components/ui/Progress";
import { EmptyState } from "@/components/community/EmptyState";
import { FeedList } from "@/components/community/FeedList";
import { LevelBadge } from "@/components/community/LevelBadge";
import { LevelProgress } from "@/components/community/LevelProgress";
import { MemberBadges } from "@/components/community/MemberBadges";
import { isOnline } from "@/components/community/MemberCard";
import { MessageButton } from "@/components/community/MessageButton";
import { RoleBadge } from "@/components/community/RoleBadge";
import { TimeAgo } from "@/components/community/TimeAgo";
import { getMemberBadges } from "@/lib/badges";
import { getViewer, isStaff } from "@/lib/community-access";
import { getFeed, getProfile, getUserComments } from "@/lib/community";
import { getMyCourses } from "@/lib/student";
import { excerpt } from "@/lib/text";
import { formatDate, initials } from "@/lib/utils";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

type Tab = "posts" | "comments" | "courses";
const TABS: { id: Tab; label: string }[] = [
  { id: "posts", label: "Posts" },
  { id: "comments", label: "Comments" },
  { id: "courses", label: "Courses" },
];

const loadProfile = cache(async (userId: string, viewerId: string) => {
  const viewer = await getViewer();
  return getProfile(userId, viewer && viewer.id === viewerId ? viewer : null);
});

export async function generateMetadata({ params }: { params: Promise<{ userId: string }> }): Promise<Metadata> {
  const { userId } = await params;
  const viewer = await getViewer();
  const profile = viewer ? await loadProfile(userId, viewer.id) : null;
  return { title: profile ? `${profile.name} — LearnHub Community` : "Member — LearnHub Community" };
}

function hostname(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}

export default async function ProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ userId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");

  const [{ userId }, sp] = await Promise.all([params, searchParams]);
  const profile = await loadProfile(userId, viewer.id);
  if (!profile) notFound();

  const tab: Tab = sp.tab === "comments" || sp.tab === "courses" ? sp.tab : "posts";
  const isSelf = profile.isSelf;
  const online = isOnline(profile.lastSeenAt);

  // Only the active tab's data is loaded. Badges are cheap and sit above the
  // tabs, so they load on every view.
  const [feed, comments, courses, badges] = await Promise.all([
    tab === "posts" ? getFeed({ viewer, authorId: userId, take: 10 }) : null,
    tab === "comments" ? getUserComments(userId, 30) : null,
    tab === "courses" ? getMyCourses(userId) : null,
    getMemberBadges(userId),
  ]);

  const stats: { label: string; value: number }[] = [
    { label: "Points", value: profile.stats.points },
    { label: "Posts", value: profile.stats.posts },
    { label: "Comments", value: profile.stats.comments },
    { label: "Courses done", value: profile.stats.coursesCompleted },
  ];

  return (
    <div className={styles.page}>
      <header className={styles.masthead}>
        <span className={styles.avatarWrap}>
          <Avatar src={profile.image ?? undefined} initials={initials(profile.name)} size="xl" />
          {online && <span className={styles.onlineDot} title="Online now" />}
        </span>
        <div className={styles.identity}>
          <div className={styles.nameRow}>
            <h1 className={styles.name}>{profile.name}</h1>
            <RoleBadge role={profile.role} />
            <LevelBadge level={profile.level} size="md" />
          </div>
          {profile.username && <p className={styles.username}>@{profile.username}</p>}
          {profile.headline && <p className={styles.headline}>{profile.headline}</p>}
          <div className={styles.meta}>
            {profile.location && <span className={styles.metaItem}><MapPin />{profile.location}</span>}
            {profile.website && (
              <a className={`${styles.metaItem} ${styles.metaLink}`} href={profile.website} target="_blank" rel="noopener noreferrer">
                <Globe />{hostname(profile.website)}
              </a>
            )}
            <span className={styles.metaItem}>Joined <span className={styles.metaDate}>{formatDate(profile.createdAt)}</span></span>
            {!online && profile.lastSeenAt && (
              <span className={styles.metaItem}>Last seen <TimeAgo date={profile.lastSeenAt} className={styles.metaDate} /></span>
            )}
          </div>
        </div>
        <div className={styles.headActions}>
          {isSelf ? (
            <Link href="/community/profile"><Button variant="outline"><PenLine className={styles.btnIcon} />Edit profile</Button></Link>
          ) : (
            <MessageButton userId={profile.id} variant="primary" />
          )}
        </div>
      </header>

      <div
        className={styles.accentRule}
        style={profile.coverColor ? { background: profile.coverColor } : undefined}
        aria-hidden="true"
      />

      <dl className={styles.stats}>
        {stats.map((s) => (
          <div key={s.label} className={styles.stat}>
            <dt className={styles.statLabel}>{s.label}</dt>
            <dd className={styles.statValue}>{s.value.toLocaleString("en-US")}</dd>
          </div>
        ))}
      </dl>

      <div className={styles.levelWrap}>
        <LevelProgress xp={profile.xp} levelInfo={profile.levelInfo} />
      </div>

      {/* Earned by finishing a course — derived from the same completion the
          leaderboard already scores (feedback §1). */}
      <MemberBadges badges={badges} isSelf={isSelf} />

      {(profile.bio || profile.interests.length > 0) && (
        <div className={styles.about}>
          {profile.bio && <p className={styles.bio}>{profile.bio}</p>}
          {profile.interests.length > 0 && (
            <ul className={styles.interests} aria-label="Interests">
              {profile.interests.map((i) => <li key={i} className={styles.interest}>{i}</li>)}
            </ul>
          )}
        </div>
      )}

      <nav className={styles.tabs} aria-label="Profile sections">
        {TABS.map((t) => {
          const count = t.id === "posts" ? profile.stats.posts : t.id === "comments" ? profile.stats.comments : profile.stats.coursesEnrolled;
          return (
            <Link
              key={t.id}
              href={t.id === "posts" ? `/community/members/${profile.id}` : `/community/members/${profile.id}?tab=${t.id}`}
              className={[styles.tab, tab === t.id ? styles.tabActive : ""].filter(Boolean).join(" ")}
              aria-current={tab === t.id ? "page" : undefined}
            >
              {t.label}
              {count > 0 && <span className={styles.tabCount}>{count}</span>}
            </Link>
          );
        })}
      </nav>

      {tab === "posts" && feed && (
        <FeedList
          initial={feed}
          params={{ authorId: userId }}
          emptyTitle={isSelf ? "You haven't posted yet" : `${profile.name} hasn't posted yet`}
          emptyHint={isSelf ? "Share a win, ask a question or start a discussion in a space." : "Posts they publish in spaces you can see will show up here."}
        />
      )}

      {tab === "comments" && comments && (
        comments.length === 0 ? (
          <EmptyState icon={<MessageSquare />} title="No comments yet" hint={isSelf ? "Jump into a discussion — replies earn points too." : "Comments will appear here."} compact />
        ) : (
          <ul className={styles.commentList}>
            {comments.map((c) => (
              <li key={c.id}>
                <Link href={`/community/post/${c.post.id}#comment-${c.id}`} className={styles.commentLink}>
                  <p className={styles.commentText}>{excerpt(c.content, 240)}</p>
                  <p className={styles.commentMeta}>
                    on <strong>{c.post.title || excerpt(c.post.excerpt, 60)}</strong>
                    {c.post.spaceName && <> · {c.post.spaceName}</>} · <TimeAgo date={c.createdAt} />
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )
      )}

      {tab === "courses" && courses && (
        courses.length === 0 ? (
          <EmptyState
            icon={<BookOpen />}
            title={isSelf ? "You're not enrolled in any course yet" : "No courses yet"}
            hint={isSelf ? "Browse the catalog and start learning today." : "Course enrollments show up here."}
            action={isSelf ? <Link href="/courses"><Button size="sm">Explore courses</Button></Link> : undefined}
            compact
          />
        ) : (
          <ul className={styles.courseList}>
            {courses.map((c) => {
              const completed = c.status === "COMPLETED";
              return (
                <li key={c.course.id} className={styles.courseItem}>
                  <span className={styles.courseThumb} aria-hidden="true">{c.course.title.charAt(0)}</span>
                  <div className={styles.courseBody}>
                    <Link href={`/courses/${c.course.slug}`} className={styles.courseTitle}>{c.course.title}</Link>
                    <div className={styles.courseProgress}>
                      <Progress value={c.progressPct} className={styles.courseBar} />
                      <span className={styles.coursePct}>{c.progressPct}%</span>
                    </div>
                    <p className={styles.courseMeta}>{c.completedLessons}/{c.totalLessons} lessons{c.course.category && <> · {c.course.category}</>}</p>
                  </div>
                  {completed ? <Badge variant="success">Completed</Badge> : <Badge variant="default">In progress</Badge>}
                </li>
              );
            })}
          </ul>
        )
      )}

      {isStaff(viewer.role) && !isSelf && (
        <p className={styles.staffNote}>Staff: manage this member&apos;s enrollments in the <Link href="/members">creator panel</Link>.</p>
      )}
    </div>
  );
}
