"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import type { MemberDTO } from "@/lib/community-types";
import { initials } from "@/lib/utils";
import styles from "./MentionTextarea.module.css";

export interface Mention {
  id: string;
  name: string;
}

interface Props {
  value: string;
  onChange: (value: string, mentions: Mention[]) => void;
  placeholder?: string;
  minRows?: number;
  autoFocus?: boolean;
  className?: string;
  /** Called on Enter (Shift+Enter inserts a newline) and always on Cmd/Ctrl+Enter. */
  onSubmitShortcut?: () => void;
  /** Set false to keep Enter as newline and only submit on Cmd/Ctrl+Enter. Default true. */
  enterToSubmit?: boolean;
  disabled?: boolean;
  id?: string;
  onFocus?: () => void;
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Converts "@Jane Doe" → "@[Jane Doe](id)" for every tracked mention (longest names first). */
export function applyMentions(text: string, mentions: Mention[]): string {
  const seen = new Set<string>();
  const unique = mentions.filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true)));
  let out = text;
  for (const m of [...unique].sort((a, b) => b.name.length - a.name.length)) {
    out = out.replace(new RegExp(`@${escapeRegExp(m.name)}(?![\\w\\]])`, "g"), `@[${m.name}](${m.id})`);
  }
  return out;
}

/** Locates an "@query" token ending at the caret. */
function activeQuery(value: string, caret: number): { start: number; query: string } | null {
  const before = value.slice(0, caret);
  const at = before.lastIndexOf("@");
  if (at === -1) return null;
  if (at > 0 && /[\w\]]/.test(before[at - 1])) return null;
  const query = before.slice(at + 1);
  if (/[\n]/.test(query) || query.length > 40) return null;
  if (/\s\s/.test(query)) return null;
  return { start: at, query };
}

export function MentionTextarea({
  value, onChange, placeholder, minRows = 3, autoFocus, className = "", onSubmitShortcut, enterToSubmit = true, disabled, id, onFocus,
}: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [mentions, setMentions] = useState<Mention[]>([]);
  const [query, setQuery] = useState<{ start: number; query: string } | null>(null);
  const [results, setResults] = useState<MemberDTO[]>([]);
  const [highlight, setHighlight] = useState(0);
  const [loading, setLoading] = useState(false);
  const reqId = useRef(0);

  // auto-resize
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value, minRows]);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  // fetch suggestions (debounced; state updates happen inside the timer callback)
  useEffect(() => {
    if (!query || query.query.trim().length === 0) return;
    const id = ++reqId.current;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/community/members?q=${encodeURIComponent(query.query.trim())}&take=6`);
        const json = await res.json();
        if (id === reqId.current) {
          setResults(Array.isArray(json.members) ? json.members : []);
          setHighlight(0);
        }
      } catch {
        if (id === reqId.current) setResults([]);
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  const update = useCallback(
    (next: string, nextMentions?: Mention[]) => {
      const m = nextMentions ?? mentions;
      onChange(next, m);
    },
    [mentions, onChange]
  );

  const refreshQuery = (el: HTMLTextAreaElement) => {
    const next = activeQuery(el.value, el.selectionStart ?? el.value.length);
    setQuery(next);
    if (!next || next.query.trim().length === 0) {
      reqId.current++;
      setResults((r) => (r.length ? [] : r));
      setLoading(false);
    }
  };

  const pick = (member: MemberDTO) => {
    const el = ref.current;
    if (!el || !query) return;
    const caret = el.selectionStart ?? value.length;
    const before = value.slice(0, query.start);
    const after = value.slice(caret);
    const inserted = `@${member.name} `;
    const next = before + inserted + after;
    const nextMentions = mentions.some((m) => m.id === member.id) ? mentions : [...mentions, { id: member.id, name: member.name }];
    setMentions(nextMentions);
    setQuery(null);
    setResults([]);
    update(next, nextMentions);
    requestAnimationFrame(() => {
      el.focus();
      const pos = before.length + inserted.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const open = !!query && query.query.trim().length > 0 && (results.length > 0 || loading);

  return (
    <div className={[styles.wrap, className].filter(Boolean).join(" ")}>
      <textarea
        id={id}
        ref={ref}
        className={styles.textarea}
        value={value}
        rows={minRows}
        placeholder={placeholder}
        disabled={disabled}
        onFocus={onFocus}
        onChange={(e) => {
          update(e.target.value);
          refreshQuery(e.target);
        }}
        onClick={(e) => refreshQuery(e.currentTarget)}
        onKeyUp={(e) => {
          if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) refreshQuery(e.currentTarget);
        }}
        onKeyDown={(e) => {
          if (open) {
            if (e.key === "ArrowDown") { e.preventDefault(); setHighlight((h) => (h + 1) % Math.max(1, results.length)); return; }
            if (e.key === "ArrowUp") { e.preventDefault(); setHighlight((h) => (h - 1 + results.length) % Math.max(1, results.length)); return; }
            if ((e.key === "Enter" || e.key === "Tab") && results[highlight]) { e.preventDefault(); pick(results[highlight]); return; }
            if (e.key === "Escape") { e.preventDefault(); setQuery(null); setResults([]); return; }
          }
          if (onSubmitShortcut && e.key === "Enter") {
            const modifier = e.metaKey || e.ctrlKey;
            if (modifier || (enterToSubmit && !e.shiftKey && !e.nativeEvent.isComposing)) {
              e.preventDefault();
              onSubmitShortcut();
            }
          }
        }}
        onBlur={() => setTimeout(() => { setQuery(null); setResults([]); }, 150)}
      />
      {open && (
        <ul className={styles.menu} role="listbox" aria-label="Mention a member">
          {loading && results.length === 0 && <li className={styles.menuHint}>Searching…</li>}
          {results.map((m, i) => (
            <li key={m.id} role="option" aria-selected={i === highlight}>
              <button
                type="button"
                className={[styles.menuItem, i === highlight ? styles.menuItemActive : ""].join(" ")}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setHighlight(i)}
                onClick={() => pick(m)}
              >
                <Avatar src={m.image ?? undefined} initials={initials(m.name)} size="sm" />
                <span className={styles.menuName}>{m.name}</span>
                {m.headline && <span className={styles.menuMeta}>{m.headline}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
