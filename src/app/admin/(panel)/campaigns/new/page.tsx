import { Header } from "@/components/layout/Header";
import {
  audienceLabel,
  getAudienceCount,
  getAudienceCourses,
  type AudienceId,
} from "@/lib/campaigns";
import { NewCampaignWizard, type AudienceOption } from "./NewCampaignWizard";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export const metadata = { title: "New campaign — LearnHub" };

export default async function NewCampaignPage() {
  const courses = await getAudienceCourses();

  // Real recipient counts, resolved up front so the wizard can show what a
  // selection actually reaches rather than a guess.
  const base: AudienceId[] = ["all", "students", "active7d"];
  const baseOptions = await Promise.all(
    base.map(async (id) => ({
      id,
      label: audienceLabel(id),
      recipients: await getAudienceCount(id),
    }))
  );

  const courseOptions = await Promise.all(
    courses.flatMap((course) => [
      (async () => {
        const id = `enrolled:${course.id}` as AudienceId;
        return { id, label: `Enrolled — ${course.title}`, recipients: await getAudienceCount(id) };
      })(),
      (async () => {
        const id = `completed:${course.id}` as AudienceId;
        return { id, label: `Completed — ${course.title}`, recipients: await getAudienceCount(id) };
      })(),
    ])
  );

  const audiences: AudienceOption[] = [...baseOptions, ...courseOptions];

  return (
    <div className={styles.page}>
      <Header title="New campaign" description="Reach your members where they are." />
      <div className={styles.content}>
        <NewCampaignWizard audiences={audiences} />
      </div>
    </div>
  );
}
