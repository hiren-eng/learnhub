"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, IndianRupee } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Select } from "@/components/ui/Select";
import { slugify } from "@/lib/utils";
import styles from "./page.module.css";

type CourseLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

interface Track {
  slug: string;
  label: string;
  isTrack: boolean;
}

const LEVELS: Array<{ value: CourseLevel; label: string }> = [
  { value: "BEGINNER", label: "Beginner" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "ADVANCED", label: "Advanced" },
];

export default function NewCoursePage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [description, setDescription] = useState("");
  // Tracks come from the shared taxonomy rather than a hardcoded list, so a new
  // vertical is a Topic row and this form picks it up on its own (feedback §1).
  const [tracks, setTracks] = useState<Track[]>([]);
  const [topicSlug, setTopicSlug] = useState("");
  const [level, setLevel] = useState<CourseLevel>("BEGINNER");
  const [price, setPrice] = useState("1999");
  const [isFree, setIsFree] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/topics")
      .then((r) => (r.ok ? r.json() : { topics: [] }))
      .then((data: { topics?: Track[] }) => {
        if (cancelled) return;
        const list = (data.topics ?? []).filter((t) => t.isTrack);
        setTracks(list);
        setTopicSlug((current) => current || list[0]?.slug || "");
      })
      .catch(() => {
        /* The select just stays empty; the course can be assigned a track in the
           builder afterwards. */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function handleTitleChange(value: string) {
    setTitle(value);
    if (!slugEdited) setSlug(slugify(value));
  }

  function handleSlugChange(value: string) {
    setSlugEdited(true);
    setSlug(slugify(value));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(false);
    setSubmitting(true);
    try {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug,
          description,
          level,
          price: isFree ? 0 : Number(price),
          category: tracks.find((t) => t.slug === topicSlug)?.label,
          topicSlugs: topicSlug ? [topicSlug] : [],
        }),
      });
      if (res.ok) {
        const course = await res.json();
        router.push(course?.id ? `/admin/courses/${course.id}` : "/admin/courses");
        return;
      }
      setError(true);
    } catch {
      setError(true);
    }
    setSubmitting(false);
  }

  return (
    <div className={styles.page}>
      <Header
        title="New course"
        description="Set up the basics — you can add content next."
      />
      <div className={styles.content}>
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.group}>
            <h2 className={styles.groupLabel}>Course details</h2>
              {error && (
                <div className={styles.errorBanner} role="alert">
                  <AlertCircle size={16} />
                  Could not create the course — is the database connected?
                </div>
              )}

              <div className={styles.field}>
                <Label htmlFor="course-title">Title</Label>
                <Input
                  id="course-title"
                  placeholder="e.g. Technical SEO for growing sites"
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  required
                  minLength={3}
                />
              </div>

              <div className={styles.field}>
                <Label htmlFor="course-slug">Slug</Label>
                <div className={styles.slugWrap}>
                  <span className={styles.slugPrefix}>
                    learnhub.com/courses/
                  </span>
                  <Input
                    id="course-slug"
                    className={styles.slugInput}
                    placeholder="complete-web-development-bootcamp"
                    value={slug}
                    onChange={(e) => handleSlugChange(e.target.value)}
                    required
                  />
                </div>
                <p className={styles.fieldHint}>
                  Auto-generated from the title. Edit it to set your own URL.
                </p>
              </div>

              <div className={styles.field}>
                <Label htmlFor="course-description">Description</Label>
                <Textarea
                  id="course-description"
                  placeholder="What will students learn? Who is this course for?"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                />
              </div>

              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <Label htmlFor="course-track">Track</Label>
                  <Select
                    id="course-track"
                    value={topicSlug}
                    onChange={(e) => setTopicSlug(e.target.value)}
                  >
                    {tracks.length === 0 && <option value="">No tracks yet</option>}
                    {tracks.map((t) => (
                      <option key={t.slug} value={t.slug}>
                        {t.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className={styles.field}>
                  <Label htmlFor="course-level">Level</Label>
                  <Select
                    id="course-level"
                    value={level}
                    onChange={(e) => setLevel(e.target.value as CourseLevel)}
                  >
                    {LEVELS.map((l) => (
                      <option key={l.value} value={l.value}>
                        {l.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

          </div>

          <div className={styles.group}>
            <h2 className={styles.groupLabel}>Pricing</h2>
              <div className={styles.field}>
                <Label htmlFor="course-price">Price</Label>
                <div className={styles.priceRow}>
                  <div className={styles.priceWrap}>
                    <IndianRupee size={15} className={styles.priceIcon} />
                    <Input
                      id="course-price"
                      className={styles.priceInput}
                      type="number"
                      min={0}
                      step={1}
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      disabled={isFree}
                    />
                  </div>
                  <label className={styles.freeToggle}>
                    <input
                      type="checkbox"
                      className={styles.checkbox}
                      checked={isFree}
                      onChange={(e) => setIsFree(e.target.checked)}
                    />
                    This course is free
                  </label>
                </div>
              </div>
          </div>
          <div className={styles.actions}>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/admin/courses")}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating…" : "Create course"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
