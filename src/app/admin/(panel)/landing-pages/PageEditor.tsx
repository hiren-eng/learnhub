"use client";

import { useState } from "react";
import { ArrowLeft, ChevronDown, ChevronUp, ExternalLink, Plus, Trash2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Select } from "@/components/ui/Select";
import {
  BLOCK_LABELS,
  BLOCK_TYPES,
  emptyBlock,
  type Block,
  type BlockType,
  type LandingPageDTO,
} from "@/lib/landing-pages";
import styles from "./page.module.css";

interface Props {
  page: LandingPageDTO;
  onClose: () => void;
  onSaved: (page: LandingPageDTO) => void;
}

export function PageEditor({ page, onClose, onSaved }: Props) {
  const [title, setTitle] = useState(page.title);
  const [slug, setSlug] = useState(page.slug);
  const [seoTitle, setSeoTitle] = useState(page.seoTitle ?? "");
  const [seoDesc, setSeoDesc] = useState(page.seoDesc ?? "");
  const [blocks, setBlocks] = useState<Block[]>(page.content.blocks);
  const [adding, setAdding] = useState<BlockType>("hero");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const patch = (index: number, next: Block) =>
    setBlocks((prev) => prev.map((b, i) => (i === index ? next : b)));

  const move = (index: number, delta: number) =>
    setBlocks((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });

  const save = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch(`/api/admin/landing-pages/${page.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug,
          seoTitle: seoTitle || null,
          seoDesc: seoDesc || null,
          content: { blocks },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Couldn't save the page.");
        return;
      }
      onSaved(data);
      setSaved(true);
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.page}>
      <Header
        title={title || "Untitled page"}
        description="Landing page editor"
        action={
          <>
            <Button variant="ghost" onClick={onClose}>
              <ArrowLeft size={15} /> All pages
            </Button>
            {page.isPublished && (
              <a href={`/p/${page.slug}`} target="_blank" rel="noopener noreferrer">
                <Button variant="outline">
                  <ExternalLink size={15} /> View
                </Button>
              </a>
            )}
            <Button onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </>
        }
      />

      <div className={styles.content}>
        {error && <p className={styles.error}>{error}</p>}
        {saved && !error && <p className={styles.saved}>Saved.</p>}

        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>Page details</h2>
          </div>
          <div className={styles.fieldGrid}>
            <div className={styles.field}>
              <Label htmlFor="lp-title">Title</Label>
              <Input id="lp-title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className={styles.field}>
              <Label htmlFor="lp-slug">URL</Label>
              <div className={styles.slugRow}>
                <span className={styles.slugPrefix}>/p/</span>
                <Input
                  id="lp-slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                />
              </div>
            </div>
            <div className={styles.field}>
              <Label htmlFor="lp-seo-title">SEO title</Label>
              <Input
                id="lp-seo-title"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="Falls back to the page title"
              />
            </div>
            <div className={styles.field}>
              <Label htmlFor="lp-seo-desc">SEO description</Label>
              <Input
                id="lp-seo-desc"
                value={seoDesc}
                onChange={(e) => setSeoDesc(e.target.value)}
                placeholder="Shown in search results"
              />
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>Content</h2>
            <span className={styles.sectionMeta}>
              {blocks.length} {blocks.length === 1 ? "block" : "blocks"}
            </span>
          </div>

          {blocks.length === 0 ? (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>This page is empty</p>
              <p className={styles.emptyHint}>Add a block below to start building it.</p>
            </div>
          ) : (
            <div className={styles.blockList}>
              {blocks.map((block, i) => (
                <div key={i} className={styles.block}>
                  <div className={styles.blockHead}>
                    <span className={styles.blockLabel}>
                      {String(i + 1).padStart(2, "0")} · {BLOCK_LABELS[block.type]}
                    </span>
                    <div className={styles.blockActions}>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        aria-label="Move up"
                        disabled={i === 0}
                        onClick={() => move(i, -1)}
                      >
                        <ChevronUp />
                      </button>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        aria-label="Move down"
                        disabled={i === blocks.length - 1}
                        onClick={() => move(i, 1)}
                      >
                        <ChevronDown />
                      </button>
                      <button
                        type="button"
                        className={[styles.iconBtn, styles.iconDanger].join(" ")}
                        aria-label="Remove block"
                        onClick={() => setBlocks((prev) => prev.filter((_, x) => x !== i))}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  </div>

                  <BlockFields block={block} onChange={(next) => patch(i, next)} />
                </div>
              ))}
            </div>
          )}

          <div className={styles.addRow}>
            <Select
              className={styles.addSelect}
              value={adding}
              onChange={(e) => setAdding(e.target.value as BlockType)}
              aria-label="Block type"
            >
              {BLOCK_TYPES.map((t) => (
                <option key={t} value={t}>
                  {BLOCK_LABELS[t]}
                </option>
              ))}
            </Select>
            <Button
              variant="outline"
              onClick={() => setBlocks((prev) => [...prev, emptyBlock(adding)])}
            >
              <Plus size={15} /> Add block
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}

function BlockFields({ block, onChange }: { block: Block; onChange: (b: Block) => void }) {
  if (block.type === "hero") {
    return (
      <div className={styles.fieldGrid}>
        <div className={styles.fieldWide}>
          <Label>Heading</Label>
          <Input value={block.heading} onChange={(e) => onChange({ ...block, heading: e.target.value })} />
        </div>
        <div className={styles.fieldWide}>
          <Label>Subheading</Label>
          <Input
            value={block.subheading ?? ""}
            onChange={(e) => onChange({ ...block, subheading: e.target.value })}
          />
        </div>
        <div className={styles.field}>
          <Label>Button label</Label>
          <Input
            value={block.ctaLabel ?? ""}
            onChange={(e) => onChange({ ...block, ctaLabel: e.target.value })}
            placeholder="Leave empty for no button"
          />
        </div>
        <div className={styles.field}>
          <Label>Button link</Label>
          <Input
            value={block.ctaHref ?? ""}
            onChange={(e) => onChange({ ...block, ctaHref: e.target.value })}
            placeholder="/courses"
          />
        </div>
      </div>
    );
  }

  if (block.type === "text") {
    return (
      <div className={styles.fieldWide}>
        <Label>Body</Label>
        <Textarea value={block.body} onChange={(e) => onChange({ ...block, body: e.target.value })} />
      </div>
    );
  }

  if (block.type === "cta") {
    return (
      <div className={styles.fieldGrid}>
        <div className={styles.fieldWide}>
          <Label>Heading</Label>
          <Input value={block.heading} onChange={(e) => onChange({ ...block, heading: e.target.value })} />
        </div>
        <div className={styles.field}>
          <Label>Button label</Label>
          <Input value={block.ctaLabel} onChange={(e) => onChange({ ...block, ctaLabel: e.target.value })} />
        </div>
        <div className={styles.field}>
          <Label>Button link</Label>
          <Input value={block.ctaHref} onChange={(e) => onChange({ ...block, ctaHref: e.target.value })} />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.featureEditor}>
      {block.items.map((item, i) => (
        <div key={i} className={styles.featureRow}>
          <div className={styles.field}>
            <Label>Title</Label>
            <Input
              value={item.title}
              onChange={(e) =>
                onChange({
                  ...block,
                  items: block.items.map((x, n) => (n === i ? { ...x, title: e.target.value } : x)),
                })
              }
            />
          </div>
          <div className={styles.fieldWide}>
            <Label>Body</Label>
            <Input
              value={item.body}
              onChange={(e) =>
                onChange({
                  ...block,
                  items: block.items.map((x, n) => (n === i ? { ...x, body: e.target.value } : x)),
                })
              }
            />
          </div>
          <button
            type="button"
            className={[styles.iconBtn, styles.iconDanger].join(" ")}
            aria-label="Remove feature"
            disabled={block.items.length === 1}
            onClick={() => onChange({ ...block, items: block.items.filter((_, n) => n !== i) })}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      <Button
        variant="ghost"
        size="sm"
        disabled={block.items.length >= 9}
        onClick={() => onChange({ ...block, items: [...block.items, { title: "", body: "" }] })}
      >
        <Plus size={14} /> Add feature
      </Button>
    </div>
  );
}
