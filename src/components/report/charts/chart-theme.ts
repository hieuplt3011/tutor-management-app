import type { CSSProperties } from "react";

/** MyClass report chart palette — keep in sync with ReportClient cards. */
export const CHART_COLORS = {
  paid: "#1a8a3c",
  unpaid: "#b45309",
  total: "#2563EB",
  muted: "#64748B",
  axis: "#94A3B8",
  grid: "rgba(226,232,240, 0.9)",
  surface: "#F8FAFC",
} as const;

/** Compact VND for axis ticks (e.g. 1.2tr, 500k). */
export function formatChartVnd(value: number): string {
  if (!Number.isFinite(value)) return "0";
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) {
    return `${trimNum(value / 1_000_000_000)}tỷ`;
  }
  if (abs >= 1_000_000) {
    return `${trimNum(value / 1_000_000)}tr`;
  }
  if (abs >= 1_000) {
    return `${trimNum(value / 1_000)}k`;
  }
  return String(Math.round(value));
}

function trimNum(n: number): string {
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export const chartCardStyle: CSSProperties = {
  background: "white",
  border: "1px solid #E2E8F0",
  borderRadius: "12px",
  padding: "16px 18px",
  overflow: "hidden",
};

export const chartTitleStyle: CSSProperties = {
  fontSize: "14px",
  fontWeight: 600,
  color: "#0F172A",
  margin: "0 0 12px",
};
