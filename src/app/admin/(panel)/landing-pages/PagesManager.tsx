"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ExternalLink,
  GraduationCap,
  Magnet,
  Pencil,
  Plus,
  Rocket,
  Trash2,
  Video,
  type LucideIcon,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { BLOCK_LABELS, type Block, type LandingPageDTO } from "@/lib/landing-pages";
import { PageEditor } from "./PageEditor";
import styles from "./page.module.css";

const TONES = ["tone0", "tone1", "tone2", "tone3"] as const;

function toneFor(slug: string) {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  return TONES[hash % TONES.length];
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(
    new Date(iso)
  );
}

interface Template {
  id: string;
  name: string;
  description: string;
  icon: LucideIcon;
  title: string;
  blocks: Block[];
}

// Templates are real starting content, not decoration — picking one creates a
// page with these blocks already in place.
const TEMPLATES: Template[] = [
  {
    id: "course-sales",
    name: "Course sales",
    description: "Long-form sales page with a headline, what's included and a closing call to action.",
    icon: GraduationCap,
    title: "Course sales page",
    blocks: [
      { type: "hero", heading: "Learn the skill, ship the work", subheading: "A practical course you can finish in a weekend.", ctaLabel: "Browse the course", ctaHref: "/courses" },
      { type: "features", items: [
        { title: "Project-based", body: "Every module ends with something you've actually built." },
        { title: "Lifetime access", body: "Come back to the material whenever you need it." },
        { title: "Community", body: "Ask questions and compare notes with other learners." },
      ] },
      { type: "cta", heading: "Ready to start?", ctaLabel: "Enrol now", ctaHref: "/courses" },
    ],
  },
  {
    id: "webinar",
    name: "Webinar",
    description: "Registration page with the session details and a single sign-up action.",
    icon: Video,
    title: "Webinar registration",
    blocks: [
      { type: "hero", heading: "Live workshop", subheading: "Join us for a 60-minute session, then bring your questions.", ctaLabel: "Save my seat", ctaHref: "/register" },
      { type: "text", body: "We'll walk through the workflow end to end and leave time for questions at the end." },
      { type: "cta", heading: "Seats are limited", ctaLabel: "Save my seat", ctaHref: "/register" },
    ],
  },
  {
    id: "lead-magnet",
    name: "Lead magnet",
    description: "Short page offering a download in exchange for a sign-up.",
    icon: Magnet,
    title: "Free checklist",
    blocks: [
      { type: "hero", heading: "Get the checklist", subheading: "The one-page version of everything covered in the course.", ctaLabel: "Send it to me", ctaHref: "/register" },
      { type: "text", body: "Sign up and the checklist lands in your inbox straight away." },
    ],
  },
  {
    id: "coming-soon",
    name: "Coming soon",
    description: "Minimal teaser page for something you haven't launched yet.",
    icon: Rocket,
    title: "Coming soon",
    blocks: [
      { type: "hero", heading: "Something new is coming", subheading: "Leave your email and we'll tell you the moment it's ready.", ctaLabel: "Notify me", ctaHref: "/register" },
    ],
  },
];

export function PagesManager({ initial }: { initial: LandingPageDTO[] }) {
  const router = useRouter();
  const [pages, setPages] = useState(initial);
  const [editing, setEditing] = useState<LandingPageDTO | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const publishedCount = pages.filter((p) => p.isPublished).length;

  const create = async (title: string, blocks: Block[]) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/landing-pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content: { blocks } }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Couldn't create the page.");
        return;
      }
      setPages((prev) => [data, ...prev]);
      setEditing(data);
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/landing-pages/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Couldn't delete the page.");
        return;
      }
      setPages((prev) => prev.filter((p) => p.id !== id));
      setConfirmDelete(null);
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const togglePublish = async (page: LandingPageDTO) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/landing-pages/${page.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !page.isPublished }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Couldn't update the page.");
        return;
      }
      setPages((prev) => prev.map((p) => (p.id === data.id ? data : p)));
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (editing) {
    return (
      <PageEditor
        page={editing}
        onClose={() => setEditing(null)}
        onSaved={(saved) => {
          setPages((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
          setEditing(saved);
          router.refresh();
        }}
      />
    );
  }

  return (
    <div className={styles.page}>
      <Header
        title="Landing pages"
        description="Standalone pages you can point campaigns and ads at."
        action={
          <Button onClick={() => create("Untitled page", [])} disabled={busy}>
            <Plus size={16} /> New page
          </Button>
        }
      />

      <div className={styles.content}>
        {error && <p className={styles.error}>{error}</p>}

        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>Your pages</h2>
            <span className={styles.sectionMeta}>
              {pages.length} total · {publishedCount} published
            </span>
          </div>

          {pages.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>No landing pages yet</p>
              <p className={styles.emptyHint}>
                Create a blank page, or start from one of the templates below.
              </p>
            </div>
          ) : (
            <div className={styles.surface}>
              {pages.map((page) => (
                <div key={page.id} className={styles.row}>
                  <div className={[styles.plate, styles[toneFor(page.slug)]].join(" ")} aria-hidden>
                    <span className={styles.plateRule} />
                    <span className={[styles.plateRule, styles.plateRuleShort].join(" ")} />
                  </div>

                  <div className={styles.rowInfo}>
                    <div className={styles.titleRow}>
                      <h3 className={styles.pageTitle}>{page.title}</h3>
                      <Badge variant={page.isPublished ? "success" : "default"}>
                        {page.isPublished ? "Published" : "Draft"}
                      </Badge>
                    </div>
                    <p className={styles.pageUrl}>/p/{page.slug}</p>
                  </div>

                  <div className={styles.stats}>
                    <div className={styles.stat}>
                      <span className={styles.statValue}>{page.content.blocks.length}</span>
                      <span className={styles.statLabel}>Blocks</span>
                    </div>
                    <div className={styles.stat}>
                      <span className={styles.statValue}>{formatDate(page.updatedAt)}</span>
                      <span className={styles.statLabel}>Updated</span>
                    </div>
                  </div>

                  {confirmDelete === page.id ? (
                    <div className={styles.confirm}>
                      <span className={styles.confirmText}>Delete this page?</span>
                      <Button variant="danger" size="sm" onClick={() => remove(page.id)} disabled={busy}>
                        Delete
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(null)}>
                        Keep
                      </Button>
                    </div>
                  ) : (
                    <div className={styles.rowActions}>
                      <Button variant="ghost" size="sm" onClick={() => togglePublish(page)} disabled={busy}>
                        {page.isPublished ? "Unpublish" : "Publish"}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setEditing(page)}>
                        <Pencil size={13} /> Edit
                      </Button>
                      {page.isPublished && (
                        <a
                          href={`/p/${page.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.iconBtn}
                          aria-label={`Open ${page.title}`}
                        >
                          <ExternalLink />
                        </a>
                      )}
                      <button
                        type="button"
                        className={[styles.iconBtn, styles.iconDanger].join(" ")}
                        aria-label={`Delete ${page.title}`}
                        onClick={() => setConfirmDelete(page.id)}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>Start from a template</h2>
            <span className={styles.sectionMeta}>{TEMPLATES.length} templates</span>
          </div>

          <div className={styles.surface}>
            {TEMPLATES.map((template) => {
              const Icon = template.icon;
              return (
                <div key={template.id} className={styles.templateRow}>
                  <span className={styles.templateIcon} aria-hidden>
                    <Icon />
                  </span>
                  <div className={styles.templateBody}>
                    <h3 className={styles.templateName}>{template.name}</h3>
                    <p className={styles.templateDesc}>{template.description}</p>
                    <p className={styles.templateBlocks}>
                      {template.blocks.map((b) => BLOCK_LABELS[b.type]).join(" · ")}
                    </p>
                  </div>
                  <div className={styles.templateAction}>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => create(template.title, template.blocks)}
                    >
                      Use template
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
