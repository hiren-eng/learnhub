"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { tickStyle, tooltipLabelStyle, tooltipStyle, useChartTheme } from "../chartTheme";
import type { EnrollmentPoint, TrendPoint } from "@/lib/admin-stats";

const money = (n: number) => `$${n.toLocaleString("en-US")}`;
const axisMoney = (v: number) =>
  v >= 1000 ? `$${(v / 1000).toFixed(1).replace(/\.0$/, "")}k` : `$${v}`;

/**
 * Recharts is pinned to 2.15.4, and the global `prefers-reduced-motion` rule
 * clamps react-smooth's transitions — so mount animation stays off or the
 * series never paints.
 */
export function RevenueTrendChart({ data }: { data: TrendPoint[] }) {
  const theme = useChartTheme();
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="analyticsRevGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.series} stopOpacity={0.16} />
            <stop offset="100%" stopColor={theme.series} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="2 4" stroke={theme.grid} vertical={false} />
        <XAxis
          dataKey="label"
          axisLine={false}
          tickLine={false}
          tick={tickStyle(theme)}
          dy={6}
          minTickGap={24}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={tickStyle(theme)}
          width={48}
          tickFormatter={axisMoney}
        />
        <Tooltip
          contentStyle={tooltipStyle(theme)}
          labelStyle={tooltipLabelStyle}
          cursor={{ stroke: theme.border }}
          formatter={(value) => [money(Number(value)), "Revenue"]}
        />
        <Area
          type="monotone"
          dataKey="value"
          stroke={theme.series}
          strokeWidth={1.75}
          fill="url(#analyticsRevGrad)"
          dot={false}
          activeDot={{ r: 3.5, strokeWidth: 0 }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function EnrollmentsBarChart({ data }: { data: EnrollmentPoint[] }) {
  const theme = useChartTheme();
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="2 4" stroke={theme.grid} vertical={false} />
        <XAxis dataKey="month" axisLine={false} tickLine={false} tick={tickStyle(theme)} dy={6} />
        <YAxis axisLine={false} tickLine={false} tick={tickStyle(theme)} width={36} allowDecimals={false} />
        <Tooltip
          contentStyle={tooltipStyle(theme)}
          labelStyle={tooltipLabelStyle}
          cursor={{ fill: theme.cursor }}
          formatter={(value) => [Number(value).toLocaleString("en-US"), "Enrollments"]}
        />
        <Bar
          dataKey="enrollments"
          fill={theme.series}
          radius={[3, 3, 0, 0]}
          maxBarSize={26}
          isAnimationActive={false}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
