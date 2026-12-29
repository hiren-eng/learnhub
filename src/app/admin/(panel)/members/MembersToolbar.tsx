"use client";

import { useState, type FormEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import styles from "./page.module.css";

interface Props {
  q: string;
  role: string;
  status: string;
  sort: string;
}

export function MembersToolbar({ q, role, status, sort }: Props) {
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
    next.delete("page"); // any filter change returns to the first page
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    push({ q: query.trim() });
  };

  return (
    <form className={styles.toolbar} onSubmit={submit} role="search">
      <div className={styles.searchWrap}>
        <Search className={styles.searchIcon} />
        <Input
          className={styles.searchInput}
          placeholder="Search by name or email…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search members"
        />
        {query && (
          <button
            type="button"
            className={styles.clearBtn}
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              push({ q: "" });
            }}
          >
            <X />
          </button>
        )}
      </div>

      <Select
        className={styles.filterSelect}
        value={role}
        onChange={(e) => push({ role: e.target.value })}
        aria-label="Filter by role"
      >
        <option value="">All roles</option>
        <option value="STUDENT">Students</option>
        <option value="INSTRUCTOR">Instructors</option>
        <option value="ADMIN">Admins</option>
      </Select>

      <Select
        className={styles.filterSelect}
        value={status}
        onChange={(e) => push({ status: e.target.value })}
        aria-label="Filter by activity"
      >
        <option value="">Any activity</option>
        <option value="active">Active (30 days)</option>
        <option value="inactive">Inactive</option>
      </Select>

      <Select
        className={styles.filterSelect}
        value={sort}
        onChange={(e) => push({ sort: e.target.value })}
        aria-label="Sort members"
      >
        <option value="newest">Newest</option>
        <option value="oldest">Oldest</option>
        <option value="name">Name A–Z</option>
        <option value="xp">Most XP</option>
        <option value="active">Recently active</option>
      </Select>
    </form>
  );
}
