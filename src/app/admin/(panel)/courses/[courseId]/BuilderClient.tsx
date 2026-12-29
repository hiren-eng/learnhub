"use client";

import { useMemo, useState } from "react";
import {
  DragDropContext,
  Draggable,
  Droppable,
  type DropResult,
} from "@hello-pangea/dnd";
import {
  AlignLeft,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Eye,
  FileText,
  GripVertical,
  Headphones,
  HelpCircle,
  Image,
  MousePointerClick,
  Plus,
  Trash2,
  Video,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Select } from "@/components/ui/Select";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { CourseMetaEditor } from "./CourseMetaEditor";
import styles from "./page.module.css";

type LessonType =
  | "VIDEO"
  | "AUDIO"
  | "PDF"
  | "IMAGE"
  | "ARTICLE"
  | "QUIZ"
  | "ASSIGNMENT";

interface Lesson {
  id: string;
  title: string;
  type: string;
  duration: number;
  isPublished: boolean;
  isFree: boolean;
  videoUrl?: string;
  description?: string;
}

interface Chapter {
  id: string;
  title: string;
  isPublished: boolean;
  lessons: Lesson[];
}

export interface BuilderCourse {
  id: string;
  title: string;
  slug: string;
  price: number;
  isFree: boolean;
  level: string;
  category: string | null;
  topicSlugs: string[];
  instructorIds: string[];
  isPublished: boolean;
  createdAt: string;
  chapters: Chapter[];
}

const LESSON_TYPE_ICONS: Record<LessonType, React.ElementType> = {
  VIDEO: Video,
  AUDIO: Headphones,
  PDF: FileText,
  IMAGE: Image,
  ARTICLE: AlignLeft,
  QUIZ: HelpCircle,
  ASSIGNMENT: ClipboardList,
};

const LESSON_TYPE_LABELS: Record<LessonType, string> = {
  VIDEO: "Video",
  AUDIO: "Audio",
  PDF: "PDF",
  IMAGE: "Image",
  ARTICLE: "Article",
  QUIZ: "Quiz",
  ASSIGNMENT: "Assignment",
};

/* Four low-saturation tones for the course plate — a quiet ground, never a
   saturated gradient placeholder (DESIGN.md §3). */
const PLATE_TONES = ["tone0", "tone1", "tone2", "tone3"] as const;

function plateTone(slug: string): string {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  return PLATE_TONES[hash % PLATE_TONES.length];
}

function typeIcon(type: string) {
  return LESSON_TYPE_ICONS[type as LessonType] ?? FileText;
}
function typeLabel(type: string) {
  return LESSON_TYPE_LABELS[type as LessonType] ?? type;
}

async function api(path: string, method: string, body?: unknown) {
  const res = await fetch(path, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export function BuilderClient({
  course,
  topics,
  staff,
}: {
  course: BuilderCourse;
  topics: { slug: string; label: string }[];
  staff: { id: string; name: string }[];
}) {
  const [chapters, setChapters] = useState<Chapter[]>(course.chapters);
  const [coursePublished, setCoursePublished] = useState(course.isPublished);
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(course.chapters.map((ch) => [ch.id, true]))
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(
    course.chapters[0]?.lessons[0]?.id ?? null
  );
  const [addingLessonFor, setAddingLessonFor] = useState<string | null>(null);
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const [addingChapter, setAddingChapter] = useState(false);
  const [newChapterTitle, setNewChapterTitle] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [dirty, setDirty] = useState(false);

  const tone = plateTone(course.slug);

  const selectedLesson = useMemo(() => {
    for (const chapter of chapters) {
      const lesson = chapter.lessons.find((l) => l.id === selectedLessonId);
      if (lesson) return lesson;
    }
    return null;
  }, [chapters, selectedLessonId]);

  const totalLessons = useMemo(
    () => chapters.reduce((sum, ch) => sum + ch.lessons.length, 0),
    [chapters]
  );

  function fail(e: unknown) {
    setError(e instanceof Error ? e.message : "Something went wrong.");
  }

  function toggleExpanded(chapterId: string) {
    setExpanded((prev) => ({ ...prev, [chapterId]: !prev[chapterId] }));
  }

  function updateSelectedLesson(patch: Partial<Lesson>) {
    if (!selectedLessonId) return;
    setDirty(true);
    setSaveState("idle");
    setChapters((prev) =>
      prev.map((chapter) => ({
        ...chapter,
        lessons: chapter.lessons.map((lesson) =>
          lesson.id === selectedLessonId ? { ...lesson, ...patch } : lesson
        ),
      }))
    );
  }

  async function saveSelectedLesson() {
    if (!selectedLesson) return;
    setSaveState("saving");
    setError("");
    try {
      await api(`/api/lessons/${selectedLesson.id}`, "PATCH", {
        title: selectedLesson.title,
        description: selectedLesson.description ?? null,
        type: selectedLesson.type,
        videoUrl: selectedLesson.videoUrl ?? null,
        duration: selectedLesson.duration,
        isPublished: selectedLesson.isPublished,
        isFree: selectedLesson.isFree,
      });
      setDirty(false);
      setSaveState("saved");
      setTimeout(() => setSaveState("idle"), 2000);
    } catch (e) {
      setSaveState("idle");
      fail(e);
    }
  }

  async function deleteSelectedLesson() {
    if (!selectedLessonId) return;
    setError("");
    try {
      await api(`/api/lessons/${selectedLessonId}`, "DELETE");
      setChapters((prev) =>
        prev.map((chapter) => ({
          ...chapter,
          lessons: chapter.lessons.filter((l) => l.id !== selectedLessonId),
        }))
      );
      setSelectedLessonId(null);
      setDirty(false);
    } catch (e) {
      fail(e);
    }
  }

  async function deleteChapter(chapterId: string) {
    setError("");
    try {
      await api(`/api/chapters/${chapterId}`, "DELETE");
      const chapter = chapters.find((ch) => ch.id === chapterId);
      if (chapter?.lessons.some((l) => l.id === selectedLessonId)) {
        setSelectedLessonId(null);
      }
      setChapters((prev) => prev.filter((ch) => ch.id !== chapterId));
    } catch (e) {
      fail(e);
    }
  }

  async function addLesson(chapterId: string) {
    const title = newLessonTitle.trim();
    if (!title) return;
    setError("");
    setBusy(true);
    try {
      const created = await api(`/api/chapters/${chapterId}/lessons`, "POST", { title });
      const lesson: Lesson = {
        id: created.id,
        title: created.title,
        type: created.type,
        duration: created.duration ?? 0,
        isPublished: created.isPublished,
        isFree: created.isFree,
        videoUrl: created.videoUrl ?? undefined,
        description: created.description ?? undefined,
      };
      setChapters((prev) =>
        prev.map((ch) =>
          ch.id === chapterId ? { ...ch, lessons: [...ch.lessons, lesson] } : ch
        )
      );
      setNewLessonTitle("");
      setAddingLessonFor(null);
      setSelectedLessonId(lesson.id);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  async function addChapter() {
    const title = newChapterTitle.trim();
    if (!title) return;
    setError("");
    setBusy(true);
    try {
      const created = await api(`/api/courses/${course.id}/chapters`, "POST", { title });
      const chapter: Chapter = {
        id: created.id,
        title: created.title,
        isPublished: created.isPublished,
        lessons: [],
      };
      setChapters((prev) => [...prev, chapter]);
      setExpanded((prev) => ({ ...prev, [chapter.id]: true }));
      setNewChapterTitle("");
      setAddingChapter(false);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  async function togglePublishCourse() {
    setError("");
    const next = !coursePublished;
    setCoursePublished(next);
    try {
      await api(`/api/courses/${course.id}`, "PATCH", { isPublished: next });
    } catch (e) {
      setCoursePublished(!next);
      fail(e);
    }
  }

  function persistOrder(next: Chapter[]) {
    api(`/api/courses/${course.id}/reorder`, "POST", {
      chapters: next.map((ch) => ({ id: ch.id, lessonIds: ch.lessons.map((l) => l.id) })),
    }).catch(fail);
  }

  function onDragEnd(result: DropResult) {
    const { source, destination, type } = result;
    if (!destination) return;
    if (
      source.droppableId === destination.droppableId &&
      source.index === destination.index
    ) {
      return;
    }

    if (type === "CHAPTER") {
      setChapters((prev) => {
        const next = [...prev];
        const [moved] = next.splice(source.index, 1);
        next.splice(destination.index, 0, moved);
        persistOrder(next);
        return next;
      });
      return;
    }

    // LESSON: reorder within a chapter or move across chapters.
    setChapters((prev) => {
      const next = prev.map((ch) => ({ ...ch, lessons: [...ch.lessons] }));
      const from = next.find((ch) => ch.id === source.droppableId);
      const to = next.find((ch) => ch.id === destination.droppableId);
      if (!from || !to) return prev;
      const [moved] = from.lessons.splice(source.index, 1);
      to.lessons.splice(destination.index, 0, moved);
      persistOrder(next);
      return next;
    });
  }

  return (
    <div className={styles.page}>
      <Header
        title={course.title}
        description="Course builder"
        action={
          <>
            <Button
              variant="outline"
              onClick={() => window.open(`/courses/${course.slug}`, "_blank")}
            >
              <Eye size={16} />
              Preview
            </Button>
            {/* Publish is the primary action; unpublishing is a step back, so it
                loses the accent rather than shouting louder than Preview. */}
            <Button variant={coursePublished ? "outline" : "primary"} onClick={togglePublishCourse}>
              {coursePublished ? "Unpublish" : "Publish"}
            </Button>
          </>
        }
      />
      <div className={styles.content}>
        {error && (
          <div className={styles.errorBanner}>
            <AlertTriangle size={15} />
            {error}
          </div>
        )}
        <div className={styles.layout}>
          {/* ── Left: curriculum ─────────────────────────────────────── */}
          <div className={styles.leftCol}>
            <section className={styles.section}>
              <div className={styles.sectionHead}>
                <h2 className={styles.sectionTitle}>Curriculum</h2>
                <span className={styles.curriculumMeta}>
                  {chapters.length} chapters · {totalLessons} lessons
                </span>
              </div>
              <div className={styles.curriculumBody}>
                <DragDropContext onDragEnd={onDragEnd}>
                  <Droppable droppableId="chapters" type="CHAPTER">
                    {(chListProvided) => (
                      <div
                        ref={chListProvided.innerRef}
                        {...chListProvided.droppableProps}
                        className={styles.chapterList}
                      >
                        {chapters.map((chapter, chapterIndex) => (
                          <Draggable
                            draggableId={chapter.id}
                            index={chapterIndex}
                            key={chapter.id}
                          >
                            {(chProvided, chSnapshot) => (
                              <div
                                ref={chProvided.innerRef}
                                {...chProvided.draggableProps}
                                className={cn(
                                  styles.chapterBlock,
                                  chSnapshot.isDragging && styles.dragging
                                )}
                              >
                                <div className={styles.chapterHeader}>
                                  <span
                                    className={styles.grip}
                                    {...chProvided.dragHandleProps}
                                    aria-label="Reorder chapter"
                                  >
                                    <GripVertical size={15} />
                                  </span>
                                  <span className={styles.chapterEyebrow}>
                                    Chapter {String(chapterIndex + 1).padStart(2, "0")}
                                  </span>
                                  <button
                                    type="button"
                                    className={styles.chevronBtn}
                                    onClick={() => toggleExpanded(chapter.id)}
                                    aria-label={
                                      expanded[chapter.id]
                                        ? "Collapse chapter"
                                        : "Expand chapter"
                                    }
                                  >
                                    {expanded[chapter.id] ? (
                                      <ChevronDown size={15} />
                                    ) : (
                                      <ChevronRight size={15} />
                                    )}
                                  </button>
                                  <span
                                    className={styles.chapterTitle}
                                    title="Chapter title"
                                  >
                                    {chapter.title}
                                  </span>
                                  <span className={styles.lessonCount}>
                                    {chapter.lessons.length}{" "}
                                    {chapter.lessons.length === 1
                                      ? "lesson"
                                      : "lessons"}
                                  </span>
                                  {chapter.isPublished ? (
                                    <Badge variant="success">Published</Badge>
                                  ) : (
                                    <Badge>Draft</Badge>
                                  )}
                                  <button
                                    type="button"
                                    className={styles.trashBtn}
                                    onClick={() => deleteChapter(chapter.id)}
                                    aria-label="Delete chapter"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>

                                {expanded[chapter.id] && (
                                  <Droppable
                                    droppableId={chapter.id}
                                    type="LESSON"
                                  >
                                    {(lsProvided, lsSnapshot) => (
                                      <div
                                        ref={lsProvided.innerRef}
                                        {...lsProvided.droppableProps}
                                        className={cn(
                                          styles.lessonList,
                                          lsSnapshot.isDraggingOver &&
                                            styles.draggingOver
                                        )}
                                      >
                                        {chapter.lessons.map(
                                          (lesson, lessonIndex) => {
                                            const TypeIcon = typeIcon(lesson.type);
                                            return (
                                              <Draggable
                                                draggableId={lesson.id}
                                                index={lessonIndex}
                                                key={lesson.id}
                                              >
                                                {(lProvided, lSnapshot) => (
                                                  <div
                                                    ref={lProvided.innerRef}
                                                    {...lProvided.draggableProps}
                                                    className={cn(
                                                      styles.lessonRow,
                                                      selectedLessonId ===
                                                        lesson.id &&
                                                        styles.lessonSelected,
                                                      lSnapshot.isDragging &&
                                                        styles.dragging
                                                    )}
                                                    onClick={() =>
                                                      setSelectedLessonId(
                                                        lesson.id
                                                      )
                                                    }
                                                  >
                                                    <span
                                                      className={styles.grip}
                                                      {...lProvided.dragHandleProps}
                                                      aria-label="Reorder lesson"
                                                    >
                                                      <GripVertical
                                                        size={14}
                                                      />
                                                    </span>
                                                    <span
                                                      className={
                                                        styles.lessonTypeIcon
                                                      }
                                                      title={typeLabel(lesson.type)}
                                                    >
                                                      <TypeIcon size={14} />
                                                    </span>
                                                    <span
                                                      className={
                                                        styles.lessonTitle
                                                      }
                                                    >
                                                      {lesson.title}
                                                    </span>
                                                    {lesson.isFree && (
                                                      <Badge variant="outline">
                                                        Free
                                                      </Badge>
                                                    )}
                                                    <span
                                                      className={
                                                        styles.lessonDuration
                                                      }
                                                    >
                                                      {lesson.duration}m
                                                    </span>
                                                    <span
                                                      className={cn(
                                                        styles.statusDot,
                                                        lesson.isPublished &&
                                                          styles.statusDotOn
                                                      )}
                                                      title={
                                                        lesson.isPublished
                                                          ? "Published"
                                                          : "Draft"
                                                      }
                                                    />
                                                  </div>
                                                )}
                                              </Draggable>
                                            );
                                          }
                                        )}
                                        {lsProvided.placeholder}
                                      </div>
                                    )}
                                  </Droppable>
                                )}

                                {addingLessonFor === chapter.id ? (
                                  <div className={styles.inlineAdd}>
                                    <Input
                                      autoFocus
                                      placeholder="Lesson title"
                                      value={newLessonTitle}
                                      onChange={(e) =>
                                        setNewLessonTitle(e.target.value)
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                          e.preventDefault();
                                          addLesson(chapter.id);
                                        }
                                      }}
                                    />
                                    <Button
                                      size="sm"
                                      disabled={busy}
                                      onClick={() => addLesson(chapter.id)}
                                    >
                                      {busy ? "Adding…" : "Add"}
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => {
                                        setAddingLessonFor(null);
                                        setNewLessonTitle("");
                                      }}
                                    >
                                      Cancel
                                    </Button>
                                  </div>
                                ) : (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className={styles.addLessonBtn}
                                    onClick={() => {
                                      setAddingLessonFor(chapter.id);
                                      setNewLessonTitle("");
                                    }}
                                  >
                                    <Plus size={14} />
                                    Add lesson
                                  </Button>
                                )}
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {chListProvided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </DragDropContext>

                {addingChapter ? (
                  <div className={styles.inlineAdd}>
                    <Input
                      autoFocus
                      placeholder="Chapter title"
                      value={newChapterTitle}
                      onChange={(e) => setNewChapterTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addChapter();
                        }
                      }}
                    />
                    <Button size="sm" disabled={busy} onClick={addChapter}>
                      {busy ? "Adding…" : "Add"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setAddingChapter(false);
                        setNewChapterTitle("");
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className={styles.addChapterBtn}
                    onClick={() => setAddingChapter(true)}
                  >
                    <Plus size={15} />
                    Add chapter
                  </button>
                )}
              </div>
            </section>
          </div>

          {/* ── Right: settings + details ────────────────────────────── */}
          <div className={styles.rightCol}>
            <section className={styles.section}>
              <div className={styles.sectionHead}>
                <h2 className={styles.sectionTitle}>Lesson settings</h2>
                {selectedLesson && (
                  <Badge variant="primary">{typeLabel(selectedLesson.type)}</Badge>
                )}
              </div>
              {selectedLesson ? (
                <>
                  <div className={styles.settingsBody}>
                    <div className={styles.field}>
                      <Label htmlFor="lesson-title">Title</Label>
                      <Input
                        id="lesson-title"
                        value={selectedLesson.title}
                        onChange={(e) =>
                          updateSelectedLesson({ title: e.target.value })
                        }
                      />
                    </div>
                    <div className={styles.field}>
                      <Label htmlFor="lesson-description">Description</Label>
                      <Textarea
                        id="lesson-description"
                        rows={3}
                        placeholder="What does this lesson cover?"
                        value={selectedLesson.description ?? ""}
                        onChange={(e) =>
                          updateSelectedLesson({
                            description: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className={styles.field}>
                      <Label htmlFor="lesson-type">Type</Label>
                      <Select
                        id="lesson-type"
                        value={selectedLesson.type}
                        onChange={(e) =>
                          updateSelectedLesson({
                            type: e.target.value as LessonType,
                          })
                        }
                      >
                        {(
                          Object.keys(LESSON_TYPE_LABELS) as LessonType[]
                        ).map((t) => (
                          <option key={t} value={t}>
                            {LESSON_TYPE_LABELS[t]}
                          </option>
                        ))}
                      </Select>
                    </div>
                    {selectedLesson.type === "VIDEO" && (
                      <div className={styles.field}>
                        <Label htmlFor="lesson-video-url">Video URL</Label>
                        <Input
                          id="lesson-video-url"
                          placeholder="https://... (mp4, YouTube or Vimeo)"
                          value={selectedLesson.videoUrl ?? ""}
                          onChange={(e) =>
                            updateSelectedLesson({
                              videoUrl: e.target.value,
                            })
                          }
                        />
                      </div>
                    )}
                    <div className={styles.field}>
                      <Label htmlFor="lesson-duration">
                        Duration (minutes)
                      </Label>
                      <Input
                        id="lesson-duration"
                        type="number"
                        min={0}
                        value={selectedLesson.duration}
                        onChange={(e) =>
                          updateSelectedLesson({
                            duration: Number(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <label className={styles.toggleRow}>
                      <span className={styles.toggleText}>
                        <span className={styles.toggleLabel}>Published</span>
                        <span className={styles.toggleHint}>
                          Visible to enrolled students
                        </span>
                      </span>
                      <input
                        type="checkbox"
                        className={styles.checkbox}
                        checked={selectedLesson.isPublished}
                        onChange={(e) =>
                          updateSelectedLesson({
                            isPublished: e.target.checked,
                          })
                        }
                      />
                    </label>
                    <label className={styles.toggleRow}>
                      <span className={styles.toggleText}>
                        <span className={styles.toggleLabel}>
                          Free preview
                        </span>
                        <span className={styles.toggleHint}>
                          Anyone can watch without enrolling
                        </span>
                      </span>
                      <input
                        type="checkbox"
                        className={styles.checkbox}
                        checked={selectedLesson.isFree}
                        onChange={(e) =>
                          updateSelectedLesson({ isFree: e.target.checked })
                        }
                      />
                    </label>
                  </div>
                  <div className={styles.sectionFooter}>
                    {dirty && saveState === "idle" && (
                      <span className={styles.unsavedHint}>Unsaved changes</span>
                    )}
                    <Button
                      variant="outline"
                      className={styles.dangerOutline}
                      onClick={deleteSelectedLesson}
                    >
                      <Trash2 size={14} />
                      Delete lesson
                    </Button>
                    <Button
                      onClick={saveSelectedLesson}
                      disabled={saveState === "saving"}
                    >
                      {saveState === "saving"
                        ? "Saving…"
                        : saveState === "saved"
                          ? "Saved ✓"
                          : "Save"}
                    </Button>
                  </div>
                </>
              ) : (
                <div>
                  <div className={styles.emptySettings}>
                    <MousePointerClick
                      size={28}
                      className={styles.emptyIcon}
                    />
                    <p>Select a lesson to edit its settings</p>
                  </div>
                </div>
              )}
            </section>

            <section className={styles.section}>
              <div className={styles.sectionHead}>
                <h2 className={styles.sectionTitle}>Track &amp; byline</h2>
              </div>
              <CourseMetaEditor
                courseId={course.id}
                topics={topics}
                staff={staff}
                initialTopicSlugs={course.topicSlugs}
                initialInstructorIds={course.instructorIds}
              />
            </section>

            <section className={styles.section}>
              <div className={styles.sectionHead}>
                <h2 className={styles.sectionTitle}>Course details</h2>
              </div>
              <div className={styles.detailsBody}>
                <div
                  className={cn(styles.detailsThumb, styles[tone])}
                  aria-hidden
                />
                <dl className={styles.detailsList}>
                  <div className={styles.detailsRow}>
                    <dt>Price</dt>
                    <dd>
                      {course.isFree || course.price === 0
                        ? "Free"
                        : formatCurrency(course.price)}
                    </dd>
                  </div>
                  <div className={styles.detailsRow}>
                    <dt>Level</dt>
                    <dd>
                      <Badge variant="info">
                        {course.level.charAt(0) +
                          course.level.slice(1).toLowerCase()}
                      </Badge>
                    </dd>
                  </div>
                  <div className={styles.detailsRow}>
                    <dt>Status</dt>
                    <dd>
                      {coursePublished ? (
                        <Badge variant="success">Published</Badge>
                      ) : (
                        <Badge>Draft</Badge>
                      )}
                    </dd>
                  </div>
                  <div className={styles.detailsRow}>
                    <dt>Chapters</dt>
                    <dd>{chapters.length}</dd>
                  </div>
                  <div className={styles.detailsRow}>
                    <dt>Lessons</dt>
                    <dd>{totalLessons}</dd>
                  </div>
                  <div className={styles.detailsRow}>
                    <dt>Created</dt>
                    <dd>{formatDate(course.createdAt)}</dd>
                  </div>
                  <div className={styles.detailsRow}>
                    <dt>Course ID</dt>
                    <dd className={styles.mono}>{course.id}</dd>
                  </div>
                </dl>
                <p className={styles.detailsNote}>
                  Video upload requires Mux/Cloudflare Stream — paste an mp4,
                  YouTube or Vimeo URL for now.
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
