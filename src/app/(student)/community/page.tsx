import { redirect } from "next/navigation";
import { AboutCard } from "@/components/community/AboutCard";
import { ContentWithRail } from "@/components/community/ContentWithRail";
import { FeedFilters } from "@/components/community/FeedFilters";
import { FeedList } from "@/components/community/FeedList";
import { LeaderboardWidget } from "@/components/community/LeaderboardWidget";
import { PostComposer } from "@/components/community/PostComposer";
import { TrendingTags } from "@/components/community/TrendingTags";
import { WelcomeBanner } from "@/components/community/WelcomeBanner";
import { getViewer } from "@/lib/community-access";
import { getCommunity, getCommunityStats, getFeed, getSpaces } from "@/lib/community";
import type { FeedFilter } from "@/lib/community-types";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

const FILTERS: FeedFilter[] = ["latest", "top", "pinned", "mine", "bookmarked"];

const EMPTY: Record<FeedFilter, { title: string; hint: string }> = {
  latest: { title: "No posts yet", hint: "Be the first to share something with the community." },
  top: { title: "Nothing trending yet", hint: "Top posts from the last 30 days show up here once people start reacting." },
  pinned: { title: "No pinned posts", hint: "Moderators can pin important posts so they stay at the top." },
  mine: { title: "You haven't posted yet", hint: "Introduce yourself or share what you're working on — your posts will appear here." },
  bookmarked: { title: "No bookmarks yet", hint: "Tap Save on any post to keep it here for later." },
};

export async function generateMetadata() {
  const community = await getCommunity();
  return { title: `${community.name} — Home`, description: community.tagline ?? community.description ?? undefined };
}

export default async function CommunityHomePage({ searchParams }: { searchParams: Promise<{ filter?: string; tag?: string }> }) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?callbackUrl=/community");

  const sp = await searchParams;
  const filter: FeedFilter = FILTERS.includes(sp.filter as FeedFilter) ? (sp.filter as FeedFilter) : "latest";
  const tag = sp.tag?.trim().replace(/^#/, "").toLowerCase() || null;

  const [community, spaces, stats, feed] = await Promise.all([
    getCommunity(),
    getSpaces(viewer),
    getCommunityStats(),
    getFeed({ viewer, filter, tag }),
  ]);

  const empty = tag
    ? { title: `No posts tagged #${tag}`, hint: "Use this hashtag in a post and it will show up here." }
    : EMPTY[filter];

  // Rendered on the server so the dateline can't drift between server and client.
  const today = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  return (
    <ContentWithRail
      rail={
        <>
          <AboutCard community={community} stats={stats} />
          <LeaderboardWidget />
          <TrendingTags />
        </>
      }
    >
      <header className={styles.masthead}>
        <h1 className={styles.name}>{community.name}</h1>
        {community.tagline && <p className={styles.tagline}>{community.tagline}</p>}
        <p className={styles.dateline}>
          <span>{today}</span>
          <span className={styles.sep}>·</span>
          <span>{stats.members.toLocaleString("en-US")} {stats.members === 1 ? "member" : "members"}</span>
          {stats.online > 0 && (
            <>
              <span className={styles.sep}>·</span>
              <span className={styles.online}><span className={styles.onlineDot} />{stats.online} online</span>
            </>
          )}
        </p>
      </header>

      {community.welcomeMessage && (
        <div className={styles.welcome}>
          <WelcomeBanner message={community.welcomeMessage} communityName={community.name} />
        </div>
      )}

      <div className={styles.composer}>
        <PostComposer spaces={spaces} viewer={{ name: viewer.name, image: viewer.image }} />
      </div>

      <div className={styles.filters}>
        <FeedFilters active={filter} tag={tag} />
      </div>

      <FeedList key={`${filter}:${tag ?? ""}`} initial={feed} params={{ filter, tag: tag ?? undefined }} emptyTitle={empty.title} emptyHint={empty.hint} />
    </ContentWithRail>
  );
}
