"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { Wordmark } from "@/components/brand/Wordmark";
import styles from "./PublicNav.module.css";

/* The public header: home, pricing, webinars, and the course catalogue for
 * guests. Deliberately lean — wordmark, four text links, one Join action. The
 * icon nav with search and the theme toggle (StudentNav) is the member app's;
 * the two share only the wordmark. */

const links = [
  { href: "/community", label: "Community" },
  { href: "/courses",   label: "Courses" },
  { href: "/webinars",  label: "Webinars" },
  { href: "/pricing",   label: "Pricing" },
];

export function PublicNav() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  // The folded menu also closes on Escape or a tap anywhere outside the header.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    const onPointer = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [menuOpen]);

  const authed = status === "authenticated" && !!session?.user;
  // Hold the CTA slot while the session resolves so a signed-in member never
  // sees a flash of "Join".
  const pending = status === "loading";

  return (
    <header ref={headerRef} className={styles.nav}>
      <div className={styles.inner}>
        <Link href="/" className={styles.logo} aria-label="hirenspeaks — home">
          <Wordmark height={22} className={styles.logoFull} />
          <Wordmark height={22} compact className={styles.logoMark} />
        </Link>

        <nav
          id="public-nav-links"
          className={[styles.links, menuOpen ? styles.linksOpen : ""].join(" ")}
          aria-label="Primary"
        >
          {links.map(({ href, label }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={[styles.link, active ? styles.linkActive : ""].join(" ")}
                aria-current={active ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </Link>
            );
          })}
          {/* Sign in sits beside Join on wide screens; in the folded menu it lives here. */}
          {!authed && !pending && (
            <Link href="/login" className={[styles.link, styles.panelOnly].join(" ")} onClick={() => setMenuOpen(false)}>
              Sign in
            </Link>
          )}
        </nav>

        <div className={styles.right}>
          {authed ? (
            <Link href="/community" className={styles.member}>
              <span className={styles.wide}>Go to community</span>
              <span className={styles.narrow}>Community</span>
            </Link>
          ) : pending ? (
            <span className={styles.placeholder} aria-hidden />
          ) : (
            <>
              <Link href="/login" className={styles.signIn}>Sign in</Link>
              <Link href="/register" className={styles.join}>Join</Link>
            </>
          )}
          <button
            type="button"
            className={styles.menuToggle}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="public-nav-links"
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
