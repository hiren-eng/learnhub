"use client";

import { useSyncExternalStore } from "react";

/**
 * Chart styling for the creator panel (DESIGN.md).
 *
 * Recharts needs concrete colour values rather than CSS variables, so the two
 * palettes are mirrored here and picked by observing `data-theme` — the same
 * mechanism ThemeToggle uses. Series colours are brand rust plus two muted tones
 * that sit inside the warm ramp; never the library's rainbow defaults.
 */

export interface ChartTheme {
  /** Primary series — brand rust. */
  series: string;
  /** Secondary series — a cool slate that recedes behind ember. */
  seriesAlt: string;
  /** Tertiary series — a warm clay. */
  seriesThird: string;
  /** Fourth slot, used only by the plan donut. */
  seriesMuted: string;
  grid: string;
  tick: string;
  cursor: string;
  surface: string;
  border: string;
  text: string;
}

const LIGHT: ChartTheme = {
  series: "#d2531f", // --brand-rust
  seriesAlt: "#5c6672",
  seriesThird: "#a3714e",
  seriesMuted: "#c3bcb1",
  grid: "#efebe4",
  tick: "#6e675f",
  cursor: "rgba(22, 20, 18, 0.04)",
  surface: "#ffffff",
  border: "#cbc4b8",
  text: "#161412", // --brand-ink
};

const DARK: ChartTheme = {
  series: "#d2531f", // --brand-rust, same in both modes
  seriesAlt: "#8d97a5",
  seriesThird: "#c7976a", // warm clay, lifted for dark
  seriesMuted: "#5a534b",
  grid: "#2b2723",
  tick: "#8a8279",
  cursor: "rgba(232, 228, 221, 0.05)",
  surface: "#1f1c19",
  border: "#3a352f",
  text: "#e8e4dd", // --brand-paper
};

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

const getSnapshot = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
const getServerSnapshot = () => "light" as const;

export function useChartTheme(): ChartTheme {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return mode === "dark" ? DARK : LIGHT;
}

/** Shared axis-tick styling: mono numerals, muted, small. */
export function tickStyle(theme: ChartTheme) {
  return {
    fill: theme.tick,
    fontSize: 11,
    fontFamily: "var(--font-mono)",
  } as const;
}

/** Tooltip chrome matching a floating surface (DESIGN.md §3). */
export function tooltipStyle(theme: ChartTheme) {
  return {
    borderRadius: 6,
    border: `1px solid ${theme.border}`,
    background: theme.surface,
    color: theme.text,
    fontSize: 12,
    fontFamily: "var(--font-mono)",
    boxShadow: "0 16px 40px -12px rgba(28, 25, 23, 0.22), 0 4px 10px rgba(28, 25, 23, 0.07)",
    padding: "8px 10px",
  } as const;
}

export const tooltipLabelStyle = {
  fontFamily: "var(--font-mono)",
  fontSize: 11,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
} as const;
