import { auth } from "@/lib/auth";
import { SessionProvider } from "@/components/providers/SessionProvider";
import { PublicNav } from "@/components/layout/PublicNav";
import { SiteFooter } from "@/components/layout/SiteFooter";
import styles from "./layout.module.css";

/* The public shell: home, pricing and the webinar schedule.
 *
 * The lean public header (PublicNav: wordmark, text links, Join) — not the
 * member app's icon nav — plus a footer, which the in-app screens don't need.
 * Signed-in members browsing here keep the same header with a way back in.
 * Individual workshop landing pages deliberately live outside this group
 * (see src/app/workshops): they carry no navigation at all. */

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  // Seed the client session from the server so PublicNav's Join / member CTA
  // is in the first HTML (every page here is already force-dynamic).
  const session = await auth();
  return (
    <SessionProvider session={session}>
      <div className={styles.shell}>
        <PublicNav />
        <main className={styles.main}>{children}</main>
        <SiteFooter />
      </div>
    </SessionProvider>
  );
}
