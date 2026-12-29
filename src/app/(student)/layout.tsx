import { auth } from "@/lib/auth";
import { SessionProvider } from "@/components/providers/SessionProvider";
import { PublicNav } from "@/components/layout/PublicNav";
import { StudentNav } from "@/components/layout/StudentNav";
import styles from "./layout.module.css";

/* Members get the icon app nav; guests (who can browse /courses and a course
 * page) get the public header. Decided here, on the server, so a guest never
 * sees the app nav flash in first. StudentNav repeats the check client-side for
 * a session that lapses mid-visit. */

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <SessionProvider session={session}>
      <div className={styles.shell}>
        {session?.user ? <StudentNav /> : <PublicNav />}
        <main className={styles.main}>{children}</main>
      </div>
    </SessionProvider>
  );
}
