import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { getViewer } from "@/lib/community-access";
import { getProfile } from "@/lib/community";
import { ProfileEditForm } from "./ProfileEditForm";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit profile — LearnHub Community" };

export default async function EditProfilePage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  const profile = await getProfile(viewer.id, viewer);
  if (!profile) redirect("/login");

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Your profile</p>
          <h1 className={styles.title}>Edit profile</h1>
          <p className={styles.standfirst}>This is how other members see you across the community.</p>
        </div>
        <Link href={`/community/members/${profile.id}`} className={styles.viewLink}>
          View public profile <ExternalLink />
        </Link>
      </header>
      <ProfileEditForm profile={profile} />
    </div>
  );
}
