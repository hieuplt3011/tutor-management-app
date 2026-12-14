"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QueryErrorState } from "@/components/ui/query-error";
import { useLessons, type LessonItem } from "@/hooks/queries/use-classroom";
import { Card, ClassDot, MonthPicker, PageBody, PageHeader } from "@/components/classroom/shared";
import AddLessonDialog from "./AddLessonDialog";
import { eachDate, monthRange } from "@/lib/lessons";
import {
  addDaysStr, formatWeekRangeVN, todayVN, vnDayName, vnWeekday, weekEndStr, weekStartStr,
} from "@/lib/time";
import { cn } from "@/lib/utils";

function LessonChip({ l, compact }: { l: LessonItem; compact?: boolean }) {
  const cancelled = l.status === "cancelled";
  const marked = l.marked.present + l.marked.absent > 0;
  return (
    <Link
      href={`/attendance?date=${l.date}`}
      className={cn(
        "block rounded-lg border px-2 py-1.5 text-xs transition-colors hover:bg-secondary",
        cancelled ? "border-dashed border-border text-muted-foreground line-through" : "border-border bg-white",
        !cancelled && !marked && l.date === todayVN() && "border-warning/60 bg-warning/10"
      )}
      title={l.note ?? undefined}
    >
      <div className="flex items-center gap-1.5">
        <ClassDot color={l.class.color} />
        <span className="truncate font-medium">{l.class.name}</span>
      </div>
      {!compact && (
        <>
          <div className="mt-0.5 whitespace-nowrap text-muted-foreground">{l.startTime}–{l.endTime}</div>
          {(l.status === "extra" || marked) && (
            <div className="mt-0.5 flex flex-wrap gap-x-1.5">
              {l.status === "extra" && <span className="text-primary">Buổi thêm</span>}
              {marked && <span className="text-success">{l.marked.present} có mặt</span>}
            </div>
          )}
        </>
      )}
    </Link>
  );
}

export default function ScheduleClient() {
  const today = todayVN();
  const [view, setView] = useState<"week" | "month">("week");
  const [weekStart, setWeekStart] = useState(weekStartStr(today));
  const [month, setMonth] = useState(today.slice(0, 7));
  const [adding, setAdding] = useState(false);

  const range = useMemo(() => {
    if (view === "week") return { from: weekStart, to: weekEndStr(weekStart) };
    const { from, to } = monthRange(month);
    return { from: weekStartStr(from), to: weekEndStr(to) };
  }, [view, weekStart, month]);

  const { data, isLoading, isError, refetch } = useLessons(range.from, range.to);
  const byDate = useMemo(() => {
    const m = new Map<string, LessonItem[]>();
    for (const l of data ?? []) m.set(l.date, [...(m.get(l.date) ?? []), l]);
    return m;
  }, [data]);
  const days = eachDate(range.from, range.to);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHeader title="Lịch dạy" subtitle={view === "week" ? formatWeekRangeVN(weekStart) : undefined}>
        <div className="flex rounded-xl border border-border bg-white p-1">
          {(["week", "month"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={cn("h-8 rounded-lg px-3 text-sm", view === v ? "bg-primary text-white" : "text-muted-foreground hover:bg-muted")}
            >
              {v === "week" ? "Tuần" : "Tháng"}
            </button>
          ))}
        </div>
        {view === "week" ? (
          <div className="flex items-center gap-1 rounded-xl border border-border bg-white p-1">
            <button type="button" aria-label="Tuần trước" onClick={() => setWeekStart(addDaysStr(weekStart, -7))} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"><ChevronLeft size={16} /></button>
            <button type="button" onClick={() => setWeekStart(weekStartStr(today))} className="h-8 rounded-lg px-2 text-sm hover:bg-muted">Tuần này</button>
            <button type="button" aria-label="Tuần sau" onClick={() => setWeekStart(addDaysStr(weekStart, 7))} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"><ChevronRight size={16} /></button>
          </div>
        ) : (
          <MonthPicker month={month} onChange={setMonth} />
        )}
        <Button size="sm" onClick={() => setAdding(true)}><Plus size={14} /> Buổi thêm</Button>
      </PageHeader>

      <PageBody>
        {isError ? (
          <QueryErrorState message="Không tải được lịch dạy" onRetry={() => refetch()} />
        ) : view === "week" ? (
          <div className="grid gap-3 md:grid-cols-7">
            {days.map((d) => {
              const list = byDate.get(d) ?? [];
              return (
                <Card key={d} className={cn("p-2.5", d === today && "border-primary", !isLoading && list.length === 0 && d !== today && "hidden md:block")}>
                  <div className={cn("mb-2 flex items-baseline justify-between text-xs font-medium", d === today ? "text-primary" : "text-muted-foreground")}>
                    <span>{vnDayName(vnWeekday(d))}</span>
                    <span>{d.slice(8)}/{d.slice(5, 7)}</span>
                  </div>
                  <div className="space-y-1.5">
                    {isLoading ? (
                      <div className="h-10 animate-pulse rounded-lg bg-muted" />
                    ) : list.length === 0 ? (
                      <div className="py-2 text-center text-xs text-muted-foreground md:py-6">—</div>
                    ) : (
                      list.map((l) => <LessonChip key={`${l.classId}-${l.startTime}`} l={l} />)
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="overflow-hidden">
            <div className="grid grid-cols-7 border-b border-border bg-muted/60 text-center text-xs font-medium text-muted-foreground">
              {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((n) => <div key={n} className="py-2">{n}</div>)}
            </div>
            <div className="grid grid-cols-7">
              {days.map((d) => {
                const list = byDate.get(d) ?? [];
                const inMonth = d.startsWith(month);
                return (
                  <div key={d} className={cn("min-h-20 border-b border-r border-border p-1 md:min-h-28 md:p-1.5", !inMonth && "bg-muted/40")}>
                    <div className={cn("mb-1 text-right text-xs", d === today ? "font-bold text-primary" : inMonth ? "text-foreground" : "text-muted-foreground")}>
                      {Number(d.slice(8))}
                    </div>
                    <div className="space-y-1">
                      {list.slice(0, 3).map((l) => <LessonChip key={`${l.classId}-${l.startTime}`} l={l} compact />)}
                      {list.length > 3 && <div className="text-[11px] text-muted-foreground">+{list.length - 3}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          Lịch lấy từ lịch cố định của từng lớp. Bấm vào một buổi để điểm danh, huỷ buổi hoặc khôi phục.{" "}
          <Link href="/calendar/sessions" className="underline">Lịch theo hoá đơn (cũ)</Link>
        </p>
      </PageBody>

      <AddLessonDialog open={adding} onOpenChange={setAdding} defaultDate={view === "week" ? (weekStart <= today && today <= weekEndStr(weekStart) ? today : weekStart) : today} />
    </div>
  );
}
