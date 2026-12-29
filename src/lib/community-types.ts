// Shared DTO types for the community portal — safe to import from both
// server components and "use client" components (no Prisma imports here).

import type { TopicDTO } from "@/lib/topic-types";

export type ReactionType = "LIKE" | "LOVE" | "CELEBRATE" | "INSIGHTFUL" | "LAUGH";
export type Privacy = "PUBLIC" | "PRIVATE" | "SECRET";
export type SpaceRole = "MEMBER" | "MODERATOR";
export type SpaceMemberStatus = "PENDING" | "APPROVED" | "BLOCKED";
export type FeedFilter = "latest" | "top" | "pinned" | "mine" | "bookmarked";

export const REACTION_TYPES: ReactionType[] = ["LIKE", "LOVE", "CELEBRATE", "INSIGHTFUL", "LAUGH"];

export const REACTION_META: Record<ReactionType, { emoji: string; label: string }> = {
  LIKE:       { emoji: "👍", label: "Like" },
  LOVE:       { emoji: "❤️", label: "Love" },
  CELEBRATE:  { emoji: "🎉", label: "Celebrate" },
  INSIGHTFUL: { emoji: "💡", label: "Insightful" },
  LAUGH:      { emoji: "😂", label: "Haha" },
};

export const SPACE_COLORS = ["#d2531f", "#b07d3a", "#6f7f4a", "#3f7a6d", "#3d6b8f", "#5b5391", "#8f4a72", "#9c4b45"];
export const COVER_COLORS = SPACE_COLORS;

export interface AuthorDTO {
  id: string;
  name: string;
  image: string | null;
  role: string;
  xp: number;
  level: number;
  username: string | null;
  headline: string | null;
}

export interface SpaceLite {
  id: string;
  name: string;
  slug: string;
  emoji: string | null;
  color: string | null;
  privacy: Privacy;
  isLocked: boolean;
}

export interface SpaceDTO extends SpaceLite {
  description: string | null;
  sortOrder: number;
  memberCount: number;
  postCount: number;
  pendingCount: number;
  createdAt: string;
  viewerStatus: SpaceMemberStatus | "NONE";
  viewerRole: SpaceRole | null;
  canView: boolean;
  canPost: boolean;
  canModerate: boolean;
}

export interface PollOptionDTO {
  id: string;
  text: string;
  votes: number;
}

export interface PollDTO {
  id: string;
  question: string;
  closesAt: string | null;
  isClosed: boolean;
  totalVotes: number;
  viewerOptionId: string | null;
  options: PollOptionDTO[];
}

export interface PostDTO {
  id: string;
  title: string | null;
  content: string;
  mediaUrls: string[];
  hashtags: string[];
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
  author: AuthorDTO;
  space: SpaceLite | null;
  lessonId: string | null;
  reactionsCount: number;
  commentsCount: number;
  reactions: { type: ReactionType; count: number }[];
  viewerReaction: ReactionType | null;
  viewerBookmarked: boolean;
  poll: PollDTO | null;
  /** Related-course chips: the post's hashtags resolved against the shared
   *  taxonomy. Unknown tags are dropped, so this is curated, not every #word. */
  topics: TopicDTO[];
  canEdit: boolean;
  canModerate: boolean;
}

export interface CommentDTO {
  id: string;
  postId: string;
  parentId: string | null;
  content: string;
  createdAt: string;
  author: AuthorDTO;
  likesCount: number;
  viewerLiked: boolean;
  canEdit: boolean;
  canModerate: boolean;
  replies: CommentDTO[];
}

export interface MemberDTO {
  id: string;
  name: string;
  image: string | null;
  role: string;
  xp: number;
  level: number;
  username: string | null;
  headline: string | null;
  location: string | null;
  createdAt: string;
  lastSeenAt: string | null;
  spaceRole?: SpaceRole;
  spaceStatus?: SpaceMemberStatus;
}

export interface ProfileDTO extends MemberDTO {
  bio: string | null;
  website: string | null;
  coverColor: string | null;
  interests: string[];
  stats: { points: number; posts: number; comments: number; coursesCompleted: number; coursesEnrolled: number };
  levelInfo: LevelInfo;
  isSelf: boolean;
}

export interface LevelInfo {
  level: number;
  current: number;      // xp at start of this level
  next: number | null;  // xp needed for next level (null at max)
  progressPct: number;  // 0-100 towards next level
}

export interface LeaderboardRow {
  rank: number;
  points: number;
  user: AuthorDTO;
}

export interface NotificationDTO {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
  actor: { id: string; name: string; image: string | null } | null;
}

export interface ConversationDTO {
  id: string;
  other: { id: string; name: string; image: string | null; role: string; lastSeenAt: string | null };
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  unreadCount: number;
}

export interface MessageDTO {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  mediaUrl: string | null;
  createdAt: string;
}

export interface SidebarLink {
  label: string;
  url: string;
}

export interface CommunityDTO {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  image: string | null;
  primaryColor: string | null;
  welcomeMessage: string | null;
  sidebarLinks: SidebarLink[];
  privacy: Privacy;
  createdAt: string;
}

export interface FeedPage {
  posts: PostDTO[];
  nextCursor: number | null;
}
