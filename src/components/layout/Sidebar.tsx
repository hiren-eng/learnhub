"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { BookOpen, CalendarClock, LayoutDashboard, Users, MessageSquare, Send, Award, FileText, BarChart3, Settings, LogOut } from "lucide-react";
import styles from "./Sidebar.module.css";
import { Avatar } from "@/components/ui/Avatar";
import { Wordmark } from "@/components/brand/Wordmark";
import { initials } from "@/lib/utils";
import { ThemeToggle } from "@/components/community/ThemeToggle";

const navItems = [
  { href: "/admin/dashboard",     icon: LayoutDashboard, label: "Dashboard" },
  { href: "/admin/courses",       icon: BookOpen,         label: "Courses" },
  { href: "/admin/webinars",      icon: CalendarClock,    label: "Webinars" },
  { href: "/admin/members",       icon: Users,            label: "Members" },
  { href: "/community",     icon: MessageSquare,    label: "Community" },
  { href: "/admin/campaigns",     icon: Send,             label: "Campaigns" },
  { href: "/admin/certificates",  icon: Award,            label: "Certificates" },
  { href: "/admin/landing-pages", icon: FileText,         label: "Landing Pages" },
  { href: "/admin/analytics",     icon: BarChart3,        label: "Analytics" },
  { href: "/admin/settings",      icon: Settings,         label: "Settings" },
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const userName  = session?.user?.name  ?? "Admin";
  const userEmail = session?.user?.email ?? "admin@learnhub.com";

  return (
    <aside className={styles.sidebar}>
      <Link href="/admin/dashboard" className={styles.logo} aria-label="hirenspeaks — dashboard">
        <Wordmark height={20} />
      </Link>

      <nav className={styles.nav}>
        {navItems.map(({ href, icon: Icon, label }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link key={href} href={href} className={[styles.navItem, active ? styles.active : ""].join(" ")}>
              <Icon />
              <span className={styles.navItemLabel}>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className={styles.userFooter}>
        <div className={styles.userCard}>
          <Avatar src={session?.user?.image ?? undefined} initials={initials(userName)} size="sm" />
          <div className={styles.userInfo}>
            <p className={styles.userName}>{userName}</p>
            <p className={styles.userEmail}>{userEmail}</p>
          </div>
          <ThemeToggle className={styles.themeBtn} />
          <button
            className={styles.signOutBtn}
            aria-label="Sign out"
            title="Sign out"
            onClick={() => signOut({ callbackUrl: "/admin" })}
          >
            <LogOut />
          </button>
        </div>
      </div>
    </aside>
  );
}
