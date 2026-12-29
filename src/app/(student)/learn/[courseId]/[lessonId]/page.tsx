import { notFound, redirect } from "next/navigation";
import { ExternalLink, FileText, Headphones, Paperclip, Video } from "lucide-react";
import { auth } from "@/lib/auth";
import { getPlayerData } from "@/lib/student";
import { Button } from "@/components/ui/Button";
import { CourseSidebar } from "./CourseSidebar";
import { QuizPlayer } from "./QuizPlayer";
import { LessonControls } from "./LessonControls";
import { LessonDiscussion } from "@/components/community/LessonDiscussion";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

const TYPE_LABELS: Record<string, string> = {
  VIDEO: "Video",
  AUDIO: "Audio",
  PDF: "PDF",
  IMAGE: "Image",
  ARTICLE: "Article",
  QUIZ: "Quiz",
  ASSIGNMENT: "Assignment",
};

function toEmbedUrl(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/watch\?.*?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]+)/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  if (url.includes("youtube.com") || url.includes("youtu.be")) return url;
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  if (url.includes("vimeo.com")) return url;
  return null;
}

export default async function LearnPage({
  params,
}: {
  params: Promise<{ courseId: string; lessonId: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { courseId, lessonId } = await params;
  const data = await getPlayerData(session.user.id, courseId, lessonId);
  if (data === "not-enrolled") redirect("/courses");
  if (!data) notFound();

  const { lesson } = data;
  const typeLabel = TYPE_LABELS[lesson.type] ?? "Lesson";
  const embedUrl = lesson.videoUrl ? toEmbedUrl(lesson.videoUrl) : null;

  return (
    <div className={styles.player}>
      <aside className={styles.sidebar}>
        <CourseSidebar
          courseId={data.course.id}
          courseSlug={data.course.slug}
          courseTitle={data.course.title}
          chapters={data.chapters}
          currentLessonId={lesson.id}
          progressPct={data.progressPct}
          completedLessons={data.completedLessons}
          totalLessons={data.totalLessons}
        />
      </aside>

      <div className={styles.content}>
        <div className={styles.contentInner}>
          <header className={styles.lessonHeader}>
            <h1 className={styles.lessonTitle}>{lesson.title}</h1>
            <p className={styles.lessonMeta}>
              {typeLabel}
              {lesson.duration != null && ` · ${lesson.duration} min`}
            </p>
          </header>

          {lesson.type === "VIDEO" &&
            (lesson.videoUrl ? (
              embedUrl ? (
                <div className={styles.videoFrame}>
                  <iframe
                    src={embedUrl}
                    title={lesson.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className={styles.videoIframe}
                  />
                </div>
              ) : (
                <div className={styles.videoFrame}>
                  <video controls className={styles.videoEl} src={lesson.videoUrl} />
                </div>
              )
            ) : (
              <div className={styles.mediaPlaceholder}>
                <Video className={styles.placeholderIcon} />
                <p>No video attached yet</p>
              </div>
            ))}

          {lesson.type === "ARTICLE" &&
            (lesson.articleBody ? (
              <div className={styles.article}>
                {lesson.articleBody.split("\n\n").map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            ) : (
              <div className={styles.mediaPlaceholder}>
                <FileText className={styles.placeholderIcon} />
                <p>Article coming soon</p>
              </div>
            ))}

          {lesson.type === "QUIZ" &&
            (lesson.quiz && lesson.quiz.questions.length > 0 ? (
              <QuizPlayer questions={lesson.quiz.questions} />
            ) : (
              <div className={styles.mediaPlaceholder}>
                <FileText className={styles.placeholderIcon} />
                <p>This quiz doesn&apos;t have any questions yet</p>
              </div>
            ))}

          {lesson.type === "AUDIO" &&
            (lesson.audioUrl ? (
              <div className={styles.audioBox}>
                <div className={styles.audioIconWrap}>
                  <Headphones />
                </div>
                <audio controls className={styles.audioEl} src={lesson.audioUrl} />
              </div>
            ) : (
              <div className={styles.mediaPlaceholder}>
                <Headphones className={styles.placeholderIcon} />
                <p>No audio attached yet</p>
              </div>
            ))}

          {lesson.type !== "VIDEO" &&
            lesson.type !== "ARTICLE" &&
            lesson.type !== "QUIZ" &&
            lesson.type !== "AUDIO" &&
            (lesson.fileUrl ? (
              <div className={styles.resourceBox}>
                <div className={styles.resourceBoxIcon}>
                  <FileText />
                </div>
                <div className={styles.resourceBoxBody}>
                  <p className={styles.resourceBoxTitle}>{typeLabel} resource</p>
                  <p className={styles.resourceBoxHint}>Opens in a new tab</p>
                </div>
                <a href={lesson.fileUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline">
                    <ExternalLink className={styles.btnIcon} />
                    Open resource
                  </Button>
                </a>
              </div>
            ) : (
              <div className={styles.mediaPlaceholder}>
                <FileText className={styles.placeholderIcon} />
                <p>Resource coming soon</p>
              </div>
            ))}

          {lesson.description && <p className={styles.description}>{lesson.description}</p>}

          {lesson.resources.length > 0 && (
            <section className={styles.resources}>
              <h2 className={styles.resourcesTitle}>Resources</h2>
              <ul className={styles.resourceList}>
                {lesson.resources.map((r) => (
                  <li key={r.id} className={styles.resourceRow}>
                    <Paperclip className={styles.resourceIcon} />
                    <span className={styles.resourceName}>{r.name}</span>
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.resourceLink}
                    >
                      Download
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className={styles.discussion}>
            <LessonDiscussion lessonId={lesson.id} />
          </div>
        </div>

        <LessonControls
          lessonId={lesson.id}
          isCompleted={lesson.isCompleted}
          prevLessonId={data.prevLessonId}
          nextLessonId={data.nextLessonId}
          courseId={data.course.id}
        />
      </div>
    </div>
  );
}
