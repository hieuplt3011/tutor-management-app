"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AttendanceStatus } from "@/lib/fees";
import { billingPeriod } from "@/lib/lessons";

/** Sticky page header used by the class, attendance, schedule and dashboard screens. */
export function PageHeader({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-10 flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-white/95 px-4 py-3 backdrop-blur md:px-8">
      <div className="min-w-0">
        <h1 className="truncate text-lg font-semibold text-foreground">{title}</h1>
        {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function PageBody({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex-1 overflow-y-auto px-4 py-4 md:px-8 md:py-6", className)}>{children}</div>;
}

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-xl border border-border bg-white", className)}>{children}</div>;
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(month: string): string {
  const [y, m] = month.split("-");
  return `Tháng ${Number(m)}/${y}`;
}

/** "15/12 – 14/01/2027" for a fee period, or "Tháng 12/2026" when it is a calendar month. */
export function periodLabel(month: string, billingDay: number): string {
  const { from, to } = billingPeriod(month, billingDay);
  if (from.endsWith("-01")) return monthLabel(month);
  const dm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
  return `${dm(from)} – ${dm(to)}/${to.slice(0, 4)}`;
}

export function MonthPicker({
  month,
  onChange,
  billingDay = 1,
}: {
  month: string;
  onChange: (m: string) => void;
  /** When set, the label shows the fee period that starts on this day. */
  billingDay?: number;
}) {
  return (
    <div className="flex items-center gap-1 rounded-xl border border-border bg-white p-1">
      <button
        type="button"
        aria-label="Tháng trước"
        onClick={() => onChange(shiftMonth(month, -1))}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
      >
        <ChevronLeft size={16} />
      </button>
      <span className="min-w-[104px] text-center text-sm font-medium">{periodLabel(month, billingDay)}</span>
      <button
        type="button"
        aria-label="Tháng sau"
        onClick={() => onChange(shiftMonth(month, 1))}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}

const STATUS_STYLE: Record<AttendanceStatus, string> = {
  present: "bg-success/10 text-success",
  excused: "bg-warning/15 text-warning-foreground",
  unexcused: "bg-destructive/10 text-destructive",
};

const STATUS_SHORT: Record<AttendanceStatus, string> = {
  present: "Có mặt",
  excused: "Vắng phép",
  unexcused: "Vắng KP",
};

export function AttendanceBadge({ status }: { status: AttendanceStatus | null }) {
  if (!status) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", STATUS_STYLE[status])}>
      {STATUS_SHORT[status]}
    </span>
  );
}

export function PaidBadge({ paid, empty }: { paid: boolean; empty?: boolean }) {
  if (empty) return <span className="text-xs text-muted-foreground">—</span>;
  return paid ? (
    <span className="inline-flex rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">Đã thu</span>
  ) : (
    <span className="inline-flex rounded-full bg-warning/15 px-2 py-0.5 text-xs font-medium text-warning-foreground">Chưa thu</span>
  );
}

export function ClassDot({ color }: { color: string | null }) {
  return <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color ?? "#93C5FD" }} />;
}

/** Text input that shows "400.000" while holding a plain number. */
export function MoneyInput({
  value,
  onChange,
  placeholder,
  id,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  placeholder?: string;
  id?: string;
}) {
  return (
    <div className="relative">
      <input
        id={id}
        inputMode="numeric"
        className="flex h-10 w-full rounded-xl border border-input bg-white px-3 pr-8 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        placeholder={placeholder}
        value={value === null ? "" : new Intl.NumberFormat("vi-VN").format(value)}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "");
          onChange(digits ? Math.min(Number(digits), 999_999_999_999) : null);
        }}
      />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">đ</span>
    </div>
  );
}

export function FieldLabel({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-medium text-muted-foreground">
      {children}
    </label>
  );
}
