import { Suspense } from "react";
import Link from "next/link";
import { Target, TrendingUp, UserCheck, Users } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Progress } from "@/components/ui/Progress";
import { auth } from "@/lib/auth";
import {
  getAdminMembers,
  getMemberStats,
  normaliseRole,
  normaliseSort,
  normaliseStatus,
  type AdminMember,
} from "@/lib/admin-members";
import { formatDate, initials } from "@/lib/utils";
import { MemberRowActions } from "./MemberRowActions";
import { MembersToolbar } from "./MembersToolbar";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export const metadata = { title: "Members — LearnHub" };

const PAGE_SIZE = 25;

const ROLE_BADGE: Record<string, { label: string; variant: "primary" | "info" | "default" }> = {
  ADMIN: { label: "Admin", variant: "primary" },
  INSTRUCTOR: { label: "Instructor", variant: "info" },
  STUDENT: { label: "Student", variant: "default" },
};

function lastSeenLabel(iso: string | null): string {
  if (!iso) return "Never";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 10) return "Online";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso);
}

function completionPct(m: AdminMember): number {
  return m.enrollmentCount > 0 ? Math.round((m.completedCount / m.enrollmentCount) * 100) : 0;
}

export default async function MembersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string; status?: string; sort?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1) || 1);

  const [session, stats, result] = await Promise.all([
    auth(),
    getMemberStats(),
    getAdminMembers({
      q: sp.q,
      role: sp.role,
      status: sp.status,
      sort: sp.sort,
      page,
      take: PAGE_SIZE,
    }),
  ]);

  const viewerId = session?.user?.id;
  const { members, total, pages } = result;
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);
  const filtered = Boolean(sp.q || sp.role || sp.status);

  const params = (patch: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams();
    const merged = { q: sp.q, role: sp.role, status: sp.status, sort: sp.sort, page, ...patch };
    for (const [k, v] of Object.entries(merged)) {
      if (v !== undefined && v !== "" && !(k === "page" && v === 1)) next.set(k, String(v));
    }
    const qs = next.toString();
    return qs ? `?${qs}` : "";
  };

  const figures = [
    { label: "Total members", value: stats.total.toLocaleString("en-US"), icon: Users },
    { label: "Active (30 days)", value: stats.active.toLocaleString("en-US"), icon: UserCheck },
    { label: "New this month", value: stats.newThisMonth.toLocaleString("en-US"), icon: TrendingUp },
    { label: "Completion rate", value: `${stats.completionRate}%`, icon: Target },
  ];

  return (
    <div className={styles.page}>
      <Header title="Members" description="Everyone with an account on your school." />

      <div className={styles.content}>
        <div className={styles.figures}>
          {figures.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.label} className={styles.figure}>
                <span className={styles.figureLabel}>
                  <Icon />
                  {f.label}
                </span>
                <span className={styles.figureValue}>{f.value}</span>
              </div>
            );
          })}
        </div>

        <div className={styles.tableCard}>
          <Suspense fallback={<div className={styles.toolbar} />}>
            <MembersToolbar
              q={sp.q ?? ""}
              role={normaliseRole(sp.role) ?? ""}
              status={normaliseStatus(sp.status) === "all" ? "" : normaliseStatus(sp.status)}
              sort={normaliseSort(sp.sort)}
            />
          </Suspense>

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Role</th>
                  <th className={styles.thNum}>Courses</th>
                  <th>Progress</th>
                  <th className={styles.thNum}>XP</th>
                  <th>Last seen</th>
                  <th>Joined</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {members.map((m) => {
                  const badge = ROLE_BADGE[m.role] ?? ROLE_BADGE.STUDENT;
                  const pct = completionPct(m);
                  return (
                    <tr key={m.id}>
                      <td>
                        <div className={styles.memberCell}>
                          <Avatar src={m.image ?? undefined} initials={initials(m.name)} size="md" />
                          <div>
                            <div className={styles.memberName}>{m.name}</div>
                            <div className={styles.memberEmail}>{m.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <Badge variant={badge.variant}>{badge.label}</Badge>
                      </td>
                      <td className={styles.numCell}>{m.enrollmentCount}</td>
                      <td>
                        <div className={styles.progressCell}>
                          <Progress value={pct} className={styles.progressBar} />
                          <span className={styles.progressLabel}>{pct}%</span>
                        </div>
                      </td>
                      <td className={styles.numCell}>{m.xp.toLocaleString("en-US")}</td>
                      <td className={styles.joinedCell}>{lastSeenLabel(m.lastSeenAt)}</td>
                      <td className={styles.joinedCell}>{formatDate(m.createdAt)}</td>
                      <td className={styles.actionsCell}>
                        <MemberRowActions
                          userId={m.id}
                          name={m.name}
                          role={m.role}
                          isSelf={m.id === viewerId}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {members.length === 0 && (
              <div className={styles.empty}>
                {filtered ? (
                  <>
                    No members match those filters.{" "}
                    <Link href="/admin/members" className={styles.emptyLink}>
                      Clear them
                    </Link>{" "}
                    to see everyone.
                  </>
                ) : (
                  <>No one has signed up yet. Share your course catalogue to bring the first members in.</>
                )}
              </div>
            )}
          </div>

          <div className={styles.footer}>
            <span className={styles.footerText}>
              {total === 0 ? "0 members" : `${from}–${to} of ${total.toLocaleString("en-US")}`}
            </span>
            <div className={styles.footerBtns}>
              {page > 1 ? (
                <Link href={`/admin/members${params({ page: page - 1 })}`}>
                  <Button variant="outline" size="sm">Prev</Button>
                </Link>
              ) : (
                <Button variant="outline" size="sm" disabled>Prev</Button>
              )}
              {page < pages ? (
                <Link href={`/admin/members${params({ page: page + 1 })}`}>
                  <Button variant="outline" size="sm">Next</Button>
                </Link>
              ) : (
                <Button variant="outline" size="sm" disabled>Next</Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
