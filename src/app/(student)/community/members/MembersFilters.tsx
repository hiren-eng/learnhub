"use client";

import { useState, type FormEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import styles from "./page.module.css";

interface Props { q: string; role: string; sort: string; total: number }

export function MembersFilters({ q, role, sort, total }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [query, setQuery] = useState(q);

  const push = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete("page");
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    push({ q: query.trim() });
  };

  return (
    <form className={styles.filters} onSubmit={submit} role="search">
      <div className={styles.searchWrap}>
        <Search className={styles.searchIcon} />
        <Input
          className={styles.searchInput}
          placeholder="Search by name or headline…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search members"
        />
        {query && (
          <button type="button" className={styles.clearBtn} aria-label="Clear search" onClick={() => { setQuery(""); push({ q: "" }); }}>
            <X />
          </button>
        )}
      </div>
      <Select className={styles.select} value={role} onChange={(e) => push({ role: e.target.value })} aria-label="Filter by role">
        <option value="">All roles</option>
        <option value="STUDENT">Students</option>
        <option value="INSTRUCTOR">Instructors</option>
        <option value="ADMIN">Admins</option>
      </Select>
      <Select className={styles.select} value={sort} onChange={(e) => push({ sort: e.target.value })} aria-label="Sort members">
        <option value="newest">Newest</option>
        <option value="points">Most points</option>
        <option value="name">Name A–Z</option>
      </Select>
      <span className={styles.count}>{total.toLocaleString("en-US")} {total === 1 ? "member" : "members"}</span>
    </form>
  );
}
