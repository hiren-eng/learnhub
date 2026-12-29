"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { tickStyle, tooltipLabelStyle, tooltipStyle, useChartTheme } from "../chartTheme";
import type { MonthPoint } from "@/lib/admin-stats";

const money = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const axisMoney = (v: number) =>
  v >= 1000 ? `₹${(v / 1000).toFixed(1).replace(/\.0$/, "")}k` : `₹${v}`;

/**
 * Revenue over the last 12 months. Recharts is pinned to 2.15.4 and the global
 * `prefers-reduced-motion` rule clamps react-smooth's transitions, so the mount
 * animation is disabled — otherwise the series never leaves its zero state.
 */
export function RevenueAreaChart({ data }: { data: MonthPoint[] }) {
  const chart = useChartTheme();
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="dashRevGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={chart.series} stopOpacity={0.16} />
            <stop offset="100%" stopColor={chart.series} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="2 4" stroke={chart.grid} vertical={false} />
        <XAxis dataKey="month" axisLine={false} tickLine={false} tick={tickStyle(chart)} dy={6} />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={tickStyle(chart)}
          width={48}
          tickFormatter={axisMoney}
        />
        <Tooltip
          contentStyle={tooltipStyle(chart)}
          labelStyle={tooltipLabelStyle}
          cursor={{ stroke: chart.border }}
          formatter={(value) => [money(Number(value)), "Revenue"]}
        />
        <Area
          type="monotone"
          dataKey="revenue"
          stroke={chart.series}
          strokeWidth={1.75}
          fill="url(#dashRevGrad)"
          dot={false}
          activeDot={{ r: 3.5, strokeWidth: 0 }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
