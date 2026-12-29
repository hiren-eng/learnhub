import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Globe, Lock, EyeOff, Megaphone, Pencil, Users } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/community/EmptyState";
import { FeedFilters } from "@/components/community/FeedFilters";
import { FeedList } from "@/components/community/FeedList";
import { PostComposer } from "@/components/community/PostComposer";
import { getViewer, isStaff } from "@/lib/community-access";
import { getFeed, getSpaceBySlug, getSpaceMembers, getSpaces } from "@/lib/community";
import type { FeedFilter, MemberDTO, SpaceDTO } from "@/lib/community-types";
import { formatDate, initials } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { JoinButton } from "./JoinButton";
import { SpaceMembersPanel } from "./SpaceMembersPanel";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

type Tab = "posts" | "members" | "about" | "requests";
const FILTERS: FeedFilter[] = ["latest", "top", "pinned", "mine"];

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ tab?: string; filter?: string; tag?: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const space = await getSpaceBySlug(slug, await getViewer());
  return { title: space ? `${space.name} — Community` : "Space — Community", description: space?.description ?? undefined };
}

const PRIVACY: Record<SpaceDTO["privacy"], { label: string; icon: typeof Globe; blurb: string }> = {
  PUBLIC: { label: "Public", icon: Globe, blurb: "Anyone in the community can see and join this space." },
  PRIVATE: { label: "Private", icon: Lock, blurb: "Listed for everyone, but posts are visible to approved members only. Join requests need moderator approval." },
  SECRET: { label: "Secret", icon: EyeOff, blurb: "Hidden from the space list. Only members added by staff can see it." },
};

export default async function SpacePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?callbackUrl=/community/space/${slug}`);

  const space = await getSpaceBySlug(slug, viewer);
  if (!space) notFound();

  const requested = (sp.tab as Tab) ?? "posts";
  const tab: Tab = requested === "requests" && !space.canModerate ? "posts" : (["posts", "members", "about", "requests"] as Tab[]).includes(requested) ? requested : "posts";
  const filter: FeedFilter = FILTERS.includes(sp.filter as FeedFilter) ? (sp.filter as FeedFilter) : "latest";
  const tag = sp.tag?.trim().replace(/^#/, "").toLowerCase() || null;
  const basePath = `/community/space/${space.slug}`;

  const [feed, spaces, members, pending] = await Promise.all([
    tab === "posts" && space.canView ? getFeed({ viewer, spaceId: space.id, filter, tag }) : Promise.resolve(null),
    tab === "posts" && space.canView ? getSpaces(viewer) : Promise.resolve([] as SpaceDTO[]),
    tab === "members" || tab === "about" ? getSpaceMembers(space.id, "APPROVED") : Promise.resolve([] as MemberDTO[]),
    tab === "requests" ? getSpaceMembers(space.id, "PENDING") : Promise.resolve([] as MemberDTO[]),
  ]);

  const privacy = PRIVACY[space.privacy];
  const PrivacyIcon = privacy.icon;
  const moderators = members.filter((m) => m.spaceRole === "MODERATOR");

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "posts", label: "Posts", count: space.postCount },
    { id: "members", label: "Members", count: space.memberCount },
    { id: "about", label: "About" },
    ...(space.canModerate ? [{ id: "requests" as Tab, label: "Requests", count: space.pendingCount }] : []),
  ];

  return (
    <div className={styles.page}>
      <div
        className={styles.accentRule}
        style={space.color ? { background: space.color } : undefined}
        aria-hidden="true"
      />

      <header className={styles.header}>
        <span className={styles.emoji} aria-hidden="true">{space.emoji ?? "#"}</span>
        <div className={styles.headerText}>
          <div className={styles.titleRow}>
            <h1 className={styles.title}>{space.name}</h1>
            <Badge variant="outline"><PrivacyIcon className={styles.badgeIcon} />{privacy.label}</Badge>
            {space.isLocked && <Badge variant="default"><Megaphone className={styles.badgeIcon} />Moderators post</Badge>}
          </div>
          {space.description && <p className={styles.description}>{space.description}</p>}
          <div className={styles.stats}>
            <span>{space.memberCount} {space.memberCount === 1 ? "member" : "members"}</span>
            <span>{space.postCount} {space.postCount === 1 ? "post" : "posts"}</span>
            {space.viewerRole === "MODERATOR" && <span className={styles.modTag}>You moderate this space</span>}
          </div>
        </div>
        <div className={styles.headerActions}>
          {isStaff(viewer.role) && (
            <Link href={`/community/settings?tab=spaces&edit=${space.id}`} className={styles.editLink}><Pencil />Edit space</Link>
          )}
          <JoinButton space={space} />
        </div>
      </header>

      <nav className={styles.tabs} aria-label="Space sections">
        {tabs.map((t) => (
          <Link key={t.id} href={t.id === "posts" ? basePath : `${basePath}?tab=${t.id}`} className={[styles.tab, tab === t.id ? styles.tabActive : ""].join(" ")} aria-current={tab === t.id ? "page" : undefined}>
            {t.label}
            {t.count !== undefined && t.count > 0 && <span className={[styles.tabCount, t.id === "requests" ? styles.tabCountAlert : ""].join(" ")}>{t.count}</span>}
          </Link>
        ))}
      </nav>

      {tab === "posts" && (
        <div className={styles.feed}>
          {!space.canView ? (
            <EmptyState
              icon={<Lock />}
              title={space.privacy === "PRIVATE" ? "This space is private" : "Members only"}
              hint={space.viewerStatus === "PENDING" ? "Your request to join is waiting for a moderator. You'll get a notification once it's approved." : "Request to join to read the posts and take part in the discussion."}
              action={<JoinButton space={space} />}
            />
          ) : (
            <>
              {space.canPost ? (
                <PostComposer spaces={spaces} defaultSpaceId={space.id} viewer={{ name: viewer.name, image: viewer.image }} />
              ) : space.isLocked ? (
                <div className={styles.lockedNote}><Megaphone />Only moderators can post in this space. You can still react and comment.</div>
              ) : space.viewerStatus !== "APPROVED" && space.privacy === "PUBLIC" ? (
                <div className={styles.lockedNote}><Users />Join this space to start posting.</div>
              ) : null}
              <FeedFilters active={filter} tag={tag} basePath={basePath} hide={["bookmarked"]} />
              <FeedList
                key={`${filter}:${tag ?? ""}`}
                initial={feed!}
                params={{ spaceId: space.id, filter, tag: tag ?? undefined }}
                emptyTitle={tag ? `No posts tagged #${tag} here` : filter === "mine" ? "You haven't posted here yet" : filter === "pinned" ? "Nothing pinned yet" : `No posts in ${space.name} yet`}
                emptyHint={space.canPost ? "Start the conversation — say hi or share what you're working on." : "Check back soon."}
              />
            </>
          )}
        </div>
      )}

      {tab === "members" && (
        space.canView ? (
          <SpaceMembersPanel spaceId={space.id} members={members} canModerate={space.canModerate} mode="members" viewerId={viewer.id} />
        ) : (
          <EmptyState icon={<Lock />} title="Members are hidden" hint="Join the space to see who's in it." action={<JoinButton space={space} />} />
        )
      )}

      {tab === "requests" && space.canModerate && (
        <SpaceMembersPanel spaceId={space.id} members={pending} canModerate mode="requests" viewerId={viewer.id} />
      )}

      {tab === "about" && (
        <div className={styles.about}>
          <section className={styles.aboutSection}>
            <h2 className={styles.aboutTitle}>About this space</h2>
            <p className={styles.aboutText}>{space.description ?? "No description yet."}</p>
            <dl className={styles.facts}>
              <div><dt>Privacy</dt><dd><PrivacyIcon className={styles.factIcon} />{privacy.label} — {privacy.blurb}</dd></div>
              <div><dt>Posting</dt><dd>{space.isLocked ? "Only moderators and staff can post; everyone can comment and react." : "All members can post."}</dd></div>
              <div><dt>Created</dt><dd>{formatDate(space.createdAt)}</dd></div>
              <div><dt>URL</dt><dd className={styles.mono}>/community/space/{space.slug}</dd></div>
            </dl>
          </section>
          <section className={styles.aboutSection}>
            <h2 className={styles.aboutTitle}>Moderators</h2>
            {moderators.length === 0 ? (
              <p className={styles.aboutText}>Staff moderate this space.</p>
            ) : (
              <ul className={styles.modList}>
                {moderators.map((m) => (
                  <li key={m.id}>
                    <Link href={`/community/members/${m.id}`} className={styles.modRow}>
                      <Avatar src={m.image ?? undefined} initials={initials(m.name)} size="sm" />
                      <span>{m.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
