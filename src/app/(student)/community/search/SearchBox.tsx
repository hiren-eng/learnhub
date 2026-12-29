"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import styles from "./page.module.css";

export function SearchBox({ initial }: { initial: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = value.trim();
    router.push(q ? `/community/search?q=${encodeURIComponent(q)}` : "/community/search");
  };

  return (
    <form className={styles.searchForm} onSubmit={submit} role="search">
      <Search className={styles.searchIcon} aria-hidden="true" />
      <input
        className={styles.searchInput}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search the community…"
        aria-label="Search posts, members, spaces and courses"
        autoFocus
        autoComplete="off"
      />
      {value && (
        <button type="button" className={styles.clearBtn} aria-label="Clear search" onClick={() => { setValue(""); router.push("/community/search"); }}>
          <X />
        </button>
      )}
    </form>
  );
}
