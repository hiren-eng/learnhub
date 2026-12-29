import { getPublishedCourses } from "@/lib/student";
import { resolveTopicsMany, getTracks } from "@/lib/topics";
import { BRAND } from "@/lib/site-content";
import { CoursesClient, type CatalogItem } from "./CoursesClient";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Courses — ${BRAND.name}`,
  description: "SEO, AEO and GEO courses taught from live client work — not theory.",
};

export default async function CoursesPage() {
  // Tracks come from the shared taxonomy, so adding a vertical (Google Ads,
  // fintech AI visibility, …) is a Topic row — the filter never needs editing.
  const [courses, tracks] = await Promise.all([getPublishedCourses(), getTracks()]);
  const topicLists = await resolveTopicsMany(courses.map((c) => c.topicSlugs));

  const items: CatalogItem[] = courses.map((course, i) => ({ ...course, topics: topicLists[i] }));

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <p className={styles.heroEyebrow}>Course catalog</p>
          <h1 className={styles.heroTitle}>Learn search as it actually works now</h1>
          <p className={styles.heroSubline}>
            Classic SEO, answer engines and generative search — taught from the same
            playbooks we run for clients, updated as the engines change.
          </p>
        </div>
      </section>

      <div className={styles.container}>
        <CoursesClient courses={items} tracks={tracks} />
      </div>
    </div>
  );
}
