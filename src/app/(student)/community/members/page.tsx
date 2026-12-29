import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/community/EmptyState";
import { MemberCard } from "@/components/community/MemberCard";
import { getViewer } from "@/lib/community-access";
import { getMembers } from "@/lib/community";
import { MembersFilters } from "./MembersFilters";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Members — LearnHub Community" };

interface SearchParams { q?: string; role?: string; sort?: string; page?: string }

const ROLES = new Set(["ADMIN", "INSTRUCTOR", "STUDENT"]);

function buildHref(sp: SearchParams, page: number): string {
  const p = new URLSearchParams();
  if (sp.q) p.set("q", sp.q);
  if (sp.role) p.set("role", sp.role);
  if (sp.sort) p.set("sort", sp.sort);
  if (page > 1) p.set("page", String(page));
  const qs = p.toString();
  return qs ? `/community/members?${qs}` : "/community/members";
}

export default async function MembersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");

  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const role = sp.role && ROLES.has(sp.role) ? sp.role : "";
  const sort = sp.sort === "points" || sp.sort === "name" ? sp.sort : "newest";
  const page = Math.max(1, Number(sp.page) || 1);

  const result = await getMembers({ q, role, sort, page, take: 24 });
  const clean: SearchParams = { q, role, sort: sort === "newest" ? "" : sort };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Directory</p>
        <h1 className={styles.title}>Members</h1>
        <p className={styles.standfirst}>
          Everyone learning here. Search by name or what they work on{q ? <> — showing matches for <strong>“{q}”</strong></> : null}.
        </p>
      </header>

      <Suspense fallback={null}>
        <MembersFilters q={q} role={role} sort={sort} total={result.total} />
      </Suspense>

      {result.members.length === 0 ? (
        <EmptyState
          icon={<Users />}
          title={q || role ? "No members match those filters" : "No members yet"}
          hint={q || role ? "Try a different name, or clear the role filter." : "Members appear here as soon as people join."}
          action={q || role ? <Link href="/community/members"><Button variant="outline" size="sm">Clear filters</Button></Link> : undefined}
        />
      ) : (
        <>
          <div className={styles.list}>
            {result.members.map((m) => (
              <MemberCard key={m.id} member={m} viewerId={viewer.id} />
            ))}
          </div>

          {result.pages > 1 && (
            <nav className={styles.pagination} aria-label="Pagination">
              {result.page > 1 ? (
                <Link href={buildHref(clean, result.page - 1)}><Button variant="ghost" size="sm"><ChevronLeft className={styles.btnIcon} />Previous</Button></Link>
              ) : (
                <Button variant="ghost" size="sm" disabled><ChevronLeft className={styles.btnIcon} />Previous</Button>
              )}
              <span className={styles.pageInfo}>Page {result.page} / {result.pages}</span>
              {result.page < result.pages ? (
                <Link href={buildHref(clean, result.page + 1)}><Button variant="ghost" size="sm">Next<ChevronRight className={styles.btnIcon} /></Button></Link>
              ) : (
                <Button variant="ghost" size="sm" disabled>Next<ChevronRight className={styles.btnIcon} /></Button>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
