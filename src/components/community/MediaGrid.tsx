"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import styles from "./MediaGrid.module.css";

export const isVideoUrl = (url: string) => /\.(mp4|webm|mov)(\?|$)/i.test(url);

interface Props {
  urls: string[];
  className?: string;
}

export function MediaGrid({ urls, className = "" }: Props) {
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? null : (i + 1) % urls.length));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? null : (i - 1 + urls.length) % urls.length));
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, urls.length]);

  if (urls.length === 0) return null;

  const layout = urls.length === 1 ? styles.one : urls.length === 2 ? styles.two : urls.length === 3 ? styles.three : styles.four;
  const visible = urls.slice(0, 4);
  const extra = urls.length - 4;

  return (
    <>
      <div className={[styles.grid, layout, className].filter(Boolean).join(" ")}>
        {visible.map((url, i) =>
          isVideoUrl(url) ? (
            <div key={url + i} className={styles.cell}>
              <video controls preload="metadata" className={styles.video} src={url} />
            </div>
          ) : (
            <button key={url + i} type="button" className={styles.cell} onClick={() => setOpen(i)} aria-label={`Open image ${i + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" loading="lazy" className={styles.img} />
              {i === 3 && extra > 0 && <span className={styles.more}>+{extra}</span>}
            </button>
          )
        )}
      </div>

      {open !== null && !isVideoUrl(urls[open]) && (
        <div className={styles.lightbox} onClick={() => setOpen(null)} role="dialog" aria-modal="true">
          <button type="button" className={styles.lbClose} aria-label="Close" onClick={() => setOpen(null)}><X /></button>
          {urls.length > 1 && (
            <button type="button" className={[styles.lbNav, styles.lbPrev].join(" ")} aria-label="Previous" onClick={(e) => { e.stopPropagation(); setOpen((open - 1 + urls.length) % urls.length); }}><ChevronLeft /></button>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={urls[open]} alt="" className={styles.lbImg} onClick={(e) => e.stopPropagation()} />
          {urls.length > 1 && (
            <button type="button" className={[styles.lbNav, styles.lbNext].join(" ")} aria-label="Next" onClick={(e) => { e.stopPropagation(); setOpen((open + 1) % urls.length); }}><ChevronRight /></button>
          )}
          <span className={styles.lbCounter}>{open + 1} / {urls.length}</span>
        </div>
      )}
    </>
  );
}
