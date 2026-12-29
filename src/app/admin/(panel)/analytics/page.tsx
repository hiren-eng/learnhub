import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  IndianRupee,
  Download,
  GraduationCap,
  Users,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { Progress } from "@/components/ui/Progress";
import tabStyles from "@/components/ui/Tabs.module.css";
import {
  getAnalyticsStats,
  getCompletionByCourse,
  getEnrollmentSeries,
  getRevenueTrend,
  getTopCourses,
  parseRange,
  rangeLabel,
  RANGES,
  type Metric,
} from "@/lib/admin-stats";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { EnrollmentsBarChart, RevenueTrendChart } from "./AnalyticsCharts";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

type FigureFormat = "money" | "count" | "percent";

const FIGURES: {
  key: "revenue" | "enrollments" | "completionRate" | "activeLearners";
  label: string;
  icon: LucideIcon;
  format: FigureFormat;
}[] = [
  { key: "revenue", label: "Revenue", icon: IndianRupee, format: "money" },
  { key: "enrollments", label: "Enrollments", icon: BookOpen, format: "count" },
  { key: "completionRate", label: "Avg. completion", icon: GraduationCap, format: "percent" },
  { key: "activeLearners", label: "Active learners", icon: Users, format: "count" },
];

function formatFigure(value: number, format: FigureFormat): string {
  if (format === "money") return formatCurrency(value);
  if (format === "percent") return `${Math.round(value)}%`;
  return formatNumber(value);
}

function Delta({ metric }: { metric: Metric }) {
  if (metric.deltaPct === null) {
    return (
      <span className={styles.figureDelta}>
        <span className={styles.figureVs}>no prior month to compare</span>
      </span>
    );
  }
  const positive = metric.deltaPct >= 0;
  return (
    <span className={`${styles.figureDelta} ${positive ? styles.deltaUp : styles.deltaDown}`}>
      {positive ? <ArrowUpRight /> : <ArrowDownRight />}
      {`${positive ? "+" : ""}${metric.deltaPct.toFixed(1)}%`}
      <span className={styles.figureVs}>vs last month</span>
    </span>
  );
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string | string[] }>;
}) {
  const { range: rangeParam } = await searchParams;
  const range = parseRange(rangeParam);

  const [stats, trend, enrollments, topCourses, completion] = await Promise.all([
    getAnalyticsStats(),
    getRevenueTrend(range),
    getEnrollmentSeries(12),
    getTopCourses(5),
    getCompletionByCourse(6),
  ]);

  return (
    <div className={styles.page}>
      <Header
        title="Analytics"
        description="Track revenue, enrollments and engagement."
        action={
          <Button variant="outline">
            <Download size={16} />
            Export report
          </Button>
        }
      />

      <div className={styles.content}>
        {/* Figures — one surface, hairline-divided; delta is text, not a pill. */}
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

        {/* Revenue over time — the tabs re-query the window server-side. */}
        <section className={styles.section}>
          <div className={styles.chartHead}>
            <h2 className={styles.sectionTitle}>Revenue over time</h2>
            <nav className={`${tabStyles.list} ${styles.headTabs}`} aria-label="Revenue range">
              {RANGES.map((r) => (
                <Link
                  key={r.key}
                  href={`/admin/analytics?range=${r.key}`}
                  scroll={false}
                  aria-current={r.key === range ? "page" : undefined}
                  className={`${tabStyles.trigger} ${r.key === range ? tabStyles.triggerActive : ""}`}
                >
                  {r.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className={styles.chartBody}>
            <RevenueTrendChart data={trend} />
          </div>
        </section>

        {/* Enrollments */}
        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>Enrollments</h2>
            <span className={styles.sectionMeta}>Last 12 months</span>
          </div>
          <div className={styles.chartBody}>
            <EnrollmentsBarChart data={enrollments} />
          </div>
        </section>

        {/* Top courses + completion */}
        <div className={styles.rowLists}>
          <section className={styles.section}>
            <div className={styles.sectionHead}>
              <h2 className={styles.sectionTitle}>Top courses</h2>
              <span className={styles.sectionMeta}>
                {topCourses.some((c) => c.revenue > 0) ? "By revenue" : "By enrollments"}
              </span>
            </div>
            <div className={styles.surface}>
              {topCourses.length === 0 ? (
                <p className={styles.empty}>
                  No enrollments yet — publish a course and it will rank here.
                </p>
              ) : (
                topCourses.map((course, i) => (
                  <div key={course.id} className={styles.tcRow}>
                    <span className={styles.tcRank}>{i + 1}</span>
                    <div className={styles.tcInfo}>
                      <span className={styles.tcTitle}>{course.title}</span>
                      <span className={styles.tcMeta}>
                        {formatNumber(course.enrollments)}{" "}
                        {course.enrollments === 1 ? "enrollment" : "enrollments"}
                      </span>
                    </div>
                    <span className={styles.tcRevenue}>{formatCurrency(course.revenue)}</span>
                    <div className={styles.tcCompletion}>
                      <div className={styles.tcCompletionBar}>
                        <Progress value={course.sharePct} />
                      </div>
                      <span className={styles.tcCompletionText}>{course.sharePct}%</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHead}>
              <h2 className={styles.sectionTitle}>Completion by course</h2>
              <span className={styles.sectionMeta}>Enrollments finished</span>
            </div>
            <div className={styles.surface}>
              {completion.length === 0 ? (
                <p className={styles.empty}>
                  Completion appears once students start finishing lessons.
                </p>
              ) : (
                completion.map((course, i) => (
                  <div key={course.id} className={styles.cmpRow}>
                    <span className={styles.cmpRank}>{i + 1}</span>
                    <div className={styles.cmpInfo}>
                      <div className={styles.cmpTop}>
                        <span className={styles.cmpName}>{course.title}</span>
                        <span className={styles.cmpMeta}>
                          {formatNumber(course.enrollments)}{" "}
                          {course.enrollments === 1 ? "enrollment" : "enrollments"}
                        </span>
                      </div>
                      <div className={styles.cmpBarRow}>
                        <div className={styles.cmpBar}>
                          <Progress value={course.completionPct} />
                        </div>
                        <span className={styles.cmpShare}>{course.completionPct}%</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        <p className={styles.footnote}>
          Revenue reflects successful payments. Showing {rangeLabel(range).toLowerCase()} of revenue
          history.
        </p>
      </div>
    </div>
  );
}
