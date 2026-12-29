import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PostCard } from "@/components/community/PostCard";
import { getViewer } from "@/lib/community-access";
import { getComments, getPostById } from "@/lib/community";
import { excerpt } from "@/lib/text";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ postId: string }> };

export async function generateMetadata({ params }: Params) {
  const { postId } = await params;
  const viewer = await getViewer();
  const post = await getPostById(postId, viewer);
  if (!post) return { title: "Post — Community" };
  const title = post.title || excerpt(post.content, 70);
  return { title: `${title} — ${post.author.name}`, description: excerpt(post.content, 160) };
}

export default async function PostDetailPage({ params }: Params) {
  const { postId } = await params;
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?callbackUrl=/community/post/${postId}`);

  const post = await getPostById(postId, viewer);
  if (!post) notFound();
  const comments = await getComments(postId, viewer, post.canModerate);

  const backHref = post.lessonId ? "/my-learning" : post.space ? `/community/space/${post.space.slug}` : "/community";
  const backLabel = post.lessonId ? "Back to my courses" : post.space ? `Back to ${post.space.name}` : "Back to community";

  return (
    <div className={styles.page}>
      <Link href={backHref} className={styles.back}><ArrowLeft />{backLabel}</Link>
      <PostCard post={post} detail initialComments={comments} />
    </div>
  );
}
