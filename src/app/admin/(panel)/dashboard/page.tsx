import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  IndianRupee,
  Mail,
  MessageSquare,
  Plus,
  TrendingUp,
  Users,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Progress } from "@/components/ui/Progress";
import { getLeaderboard } from "@/lib/community";
import { levelForXp } from "@/lib/gamification";
import {
  getDashboardStats,
  getRecentCampaigns,
  getRecentEnrollments,
  getRevenueSeries,
  getTopCourses,
  type Metric,
} from "@/lib/admin-stats";
import { formatCurrency, formatDate, formatNumber, initials } from "@/lib/utils";
import { RevenueAreaChart } from "./DashboardCharts";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

/* ─── Figure formatting ─────────────────────────────────────────────────────── */

type FigureFormat = "money" | "count" | "percent";

const FIGURES: { key: "revenue" | "members" | "enrollments" | "completionRate"; label: string; icon: LucideIcon; format: FigureFormat }[] = [
  { key: "revenue", label: "Total revenue", icon: IndianRupee, format: "money" },
  { key: "members", label: "Members", icon: Users, format: "count" },
  { key: "enrollments", label: "Course enrollments", icon: BookOpen, format: "count" },
  { key: "completionRate", label: "Completion rate", icon: TrendingUp, format: "percent" },
];

function formatFigure(value: number, format: FigureFormat): string {
  if (format === "money") return formatCurrency(value);
  if (format === "percent") return `${Math.round(value)}%`;
  return formatNumber(value);
}

/** A missing baseline prints an em dash — never "+∞%". */
function Delta({ metric }: { metric: Metric }) {
  if (metric.deltaPct === null) {
    return (
      <span className={styles.figureDelta}>
        <span className={styles.sectionMeta}>no prior month to compare</span>
      </span>
    );
  }
  const positive = metric.deltaPct >= 0;
  return (
    <span className={`${styles.figureDelta} ${positive ? styles.deltaUp : styles.deltaDown}`}>
      {positive ? <ArrowUpRight /> : <ArrowDownRight />}
      {`${positive ? "+" : ""}${metric.deltaPct.toFixed(1)}%`}
      <span className={styles.sectionMeta}>vs last month</span>
    </span>
  );
}

/* A stable low-saturation ground per course — a quiet identity, not a rainbow
   placeholder (DESIGN.md). */
const TONES = [styles.tone0, styles.tone1, styles.tone2, styles.tone3];

function toneFor(key: string) {
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return TONES[hash % TONES.length];
}

const CAMPAIGN_ICONS: Record<string, LucideIcon> = {
  EMAIL: Mail,
  WHATSAPP: MessageSquare,
  PUSH: Bell,
};

const CAMPAIGN_STATUS: Record<string, { label: string; variant: "success" | "info" | "default" | "danger" }> = {
  SENT: { label: "Sent", variant: "success" },
  SCHEDULED: { label: "Scheduled", variant: "info" },
  DRAFT: { label: "Draft", variant: "default" },
  FAILED: { label: "Failed", variant: "danger" },
};

/* ─── Page ──────────────────────────────────────────────────────────────────── */

export default async function DashboardPage() {
  const [stats, revenueSeries, topCourses, recentEnrollments, campaigns, leaderboard] =
    await Promise.all([
      getDashboardStats(),
      getRevenueSeries(12),
      getTopCourses(5),
      getRecentEnrollments(6),
      getRecentCampaigns(4),
      getLeaderboard("month", 5),
    ]);

  return (
    <div className={styles.page}>
      <Header
        title="Dashboard"
        description="Welcome back — here's what's happening."
        action={
          <Link href="/admin/courses/new">
            <Button>
              <Plus size={16} />
              New course
            </Button>
          </Link>
        }
      />

      <div className={styles.content}>
        {/* Figures — one surface, hairline-divided, delta as text not a pill. */}
        <div className={styles.figures}>
          {FIGURES.map(({ key, label, icon: Icon, format }) => {
            const metric = stats[key];
            return (
              <div key={key} className={styles.figure}>
                <span className={styles.figureLabel}>
                  <Icon />
                  {label}
                </span>
                <span className={styles.figureValue}>{formatFigure(metric.value, format)}</span>
                <Delta metric={metric} />
              </div>
            );
          })}
        </div>

        {/* Revenue + top courses */}
        <div className={styles.rowMain}>
          <section className={styles.section}>
            <div className={styles.sectionHead}>
              <h2 className={styles.sectionTitle}>Revenue</h2>
              <span className={styles.sectionMeta}>Last 12 months</span>
            </div>
            <div className={styles.chartBody}>
              <RevenueAreaChart data={revenueSeries} />
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHead}>
              <h2 className={styles.sectionTitle}>Top courses</h2>
              <Link href="/admin/courses" className={styles.sectionLink}>
                View all
              </Link>
            </div>
            <div className={styles.surface}>
              {topCourses.length === 0 ? (
                <p className={styles.empty}>
                  No enrollments yet — publish a course and it will rank here.
                </p>
              ) : (
                topCourses.map((course, i) => (
                  <div key={course.id} className={styles.courseRow}>
                    <span className={styles.courseRank}>{i + 1}</span>
                    <span className={[styles.plate, toneFor(course.title)].join(" ")}>
                      <span className={styles.plateInitial}>{course.title.charAt(0)}</span>
                    </span>
                    <div className={styles.courseInfo}>
                      <span className={styles.courseTitle}>{course.title}</span>
                      <span className={styles.courseMeta}>
                        {formatNumber(course.enrollments)}{" "}
                        {course.enrollments === 1 ? "enrollment" : "enrollments"}
                      </span>
                    </div>
                    <div className={styles.courseRight}>
                      <span className={styles.courseRevenue}>{formatCurrency(course.revenue)}</span>
                      <div className={styles.courseShare}>
                        <Progress value={course.sharePct} />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Recent enrollments + campaigns */}
        <div className={styles.rowSecondary}>
          <section className={styles.section}>
            <div className={styles.sectionHead}>
              <h2 className={styles.sectionTitle}>Recent enrollments</h2>
              <Link href="/admin/members" className={styles.sectionLink}>
                View all
              </Link>
            </div>
            <div className={styles.surface}>
              {recentEnrollments.length === 0 ? (
                <p className={styles.empty}>
                  No one has enrolled yet. Share a course link to get your first student.
                </p>
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Member</th>
                        <th>Course</th>
                        <th>Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentEnrollments.map((row) => (
                        <tr key={row.id}>
                          <td>
                            <div className={styles.memberCell}>
                              <Avatar
                                src={row.user.image ?? undefined}
                                initials={initials(row.user.name)}
                                size="sm"
                              />
                              <div className={styles.memberInfo}>
                                <span className={styles.memberName}>{row.user.name}</span>
                                <span className={styles.memberEmail}>{row.user.email}</span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className={styles.courseCell}>{row.course.title}</span>
                          </td>
                          <td>
                            <span className={styles.dateCell}>{formatDate(row.createdAt)}</span>
                          </td>
                          <td>
                            <Badge variant={row.status === "COMPLETED" ? "success" : "info"}>
                              {row.status === "COMPLETED" ? "Completed" : "Active"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHead}>
              <h2 className={styles.sectionTitle}>Campaigns</h2>
              <Link href="/admin/campaigns" className={styles.sectionLink}>
                View all
              </Link>
            </div>
            <div className={styles.surface}>
              {campaigns.length === 0 ? (
                <p className={styles.empty}>
                  No campaigns yet — create one to email or notify your members.
                </p>
              ) : (
                campaigns.map((campaign) => {
                  const Icon = CAMPAIGN_ICONS[campaign.type] ?? Mail;
                  const status = CAMPAIGN_STATUS[campaign.status] ?? {
                    label: campaign.status,
                    variant: "default" as const,
                  };
                  return (
                    <div key={campaign.id} className={styles.campaignRow}>
                      <span className={styles.campaignIcon}>
                        <Icon />
                      </span>
                      <div className={styles.campaignInfo}>
                        <span className={styles.campaignName}>{campaign.name}</span>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </div>
                      <div className={styles.campaignStats}>
                        <div className={styles.campaignStat}>
                          <span className={styles.campaignStatValue}>
                            {campaign.openRate !== null ? `${campaign.openRate}%` : "—"}
                          </span>
                          <span className={styles.campaignStatLabel}>Open</span>
                        </div>
                        <div className={styles.campaignStat}>
                          <span className={styles.campaignStatValue}>
                            {campaign.clickRate !== null ? `${campaign.clickRate}%` : "—"}
                          </span>
                          <span className={styles.campaignStatLabel}>Click</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Leaderboard */}
        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>Leaderboard</h2>
            <span className={styles.sectionMeta}>This month</span>
          </div>
          <div className={styles.surface}>
            {leaderboard.rows.length === 0 ? (
              <p className={styles.empty}>
                No points earned this month yet. Members climb by posting, commenting and
                finishing lessons.
              </p>
            ) : (
              leaderboard.rows.map((row) => {
                const level = levelForXp(row.user.xp);
                return (
                  <div key={row.user.id} className={styles.leaderRow}>
                    <span
                      className={`${styles.leaderRank} ${row.rank <= 3 ? styles.leaderTop : ""}`}
                    >
                      {row.rank}
                    </span>
                    <Avatar
                      src={row.user.image ?? undefined}
                      initials={initials(row.user.name)}
                      size="md"
                    />
                    <div className={styles.leaderInfo}>
                      <span className={styles.leaderName}>{row.user.name}</span>
                      <span className={styles.leaderXp}>{formatNumber(row.points)} points</span>
                    </div>
                    <span className={styles.leaderLevel}>Level {level.level}</span>
                    <div className={styles.leaderProgressWrap}>
                      <div className={styles.leaderProgressBar}>
                        <Progress value={level.progressPct} />
                      </div>
                      <span className={styles.leaderProgressText}>{level.progressPct}%</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
