"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { CalendarClock, Compass, GraduationCap, Search, Users, X } from "lucide-react";
import { Wordmark } from "@/components/brand/Wordmark";
import { NavLive } from "@/components/community/NavLive";
import { ThemeToggle } from "@/components/community/ThemeToggle";
import { UserMenu } from "@/components/community/UserMenu";
import { PublicNav } from "./PublicNav";
import styles from "./StudentNav.module.css";

const links = [
  { href: "/community",   icon: Users,          label: "Community" },
  { href: "/courses",     icon: Compass,        label: "Courses" },
  { href: "/webinars",    icon: CalendarClock,  label: "Webinars" },
  { href: "/my-learning", icon: GraduationCap,  label: "My learning" },
];

export function StudentNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    router.push(`/community/search?q=${encodeURIComponent(q)}`);
    setSearchOpen(false);
  };

  const authed = status === "authenticated" && !!session?.user;
  // While the session resolves, show a neutral placeholder rather than the
  // guest CTA — otherwise every page load briefly tells a signed-in member
  // they are signed out.
  const pending = status === "loading";

  // The icon nav is the member app's. A guest (e.g. browsing /courses, or whose
  // session just lapsed) gets the lean public header instead. The (student)
  // layout makes the same call on the server so guests never see this flip.
  if (status === "unauthenticated") return <PublicNav />;

  return (
    <header className={styles.nav}>
      <div className={styles.inner}>
        <Link href="/" className={styles.logo} aria-label="hirenspeaks — home">
          <Wordmark height={20} className={styles.logoFull} />
          <Wordmark height={20} compact className={styles.logoMark} />
        </Link>

        <nav className={styles.links} aria-label="Primary">
          {links.map(({ href, icon: Icon, label }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <Link key={href} href={href} className={[styles.link, active ? styles.linkActive : ""].join(" ")}>
                <Icon />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className={styles.right}>
          {authed ? (
            <>
              <form
                className={[styles.search, searchOpen ? styles.searchOpen : ""].join(" ")}
                onSubmit={submitSearch}
                role="search"
              >
                <Search className={styles.searchIcon} />
                <input
                  ref={inputRef}
                  className={styles.searchInput}
                  placeholder="Search community…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Escape") setSearchOpen(false); }}
                  aria-label="Search community"
                />
                <button type="button" className={styles.searchClose} aria-label="Close search" onClick={() => setSearchOpen(false)}>
                  <X />
                </button>
              </form>
              <button
                type="button"
                className={styles.searchToggle}
                aria-label="Search"
                onClick={() => setSearchOpen(true)}
              >
                <Search />
              </button>
              <NavLive />
              <ThemeToggle />
              <UserMenu user={session!.user} />
            </>
          ) : pending ? (
            <>
              <ThemeToggle />
              <span className={styles.sessionPlaceholder} aria-hidden />
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
