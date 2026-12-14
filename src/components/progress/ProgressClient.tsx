"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QueryErrorState } from "@/components/ui/query-error";
import { useProgress, type ProgressData } from "@/hooks/queries/use-classroom";
import { AttendanceBadge, Card, PageBody, PageHeader } from "@/components/classroom/shared";
import { formatDateVN } from "@/lib/time";
import { cn } from "@/lib/utils";

type CriterionView = ProgressData["criteria"][number];

function fmt(n: number) {
  return (Math.round(n * 10) / 10).toLocaleString("vi-VN");
}

/** Score per lesson as a small line, oldest on the left. */
function Sparkline({ values, min, max }: { values: number[]; min: number; max: number }) {
  if (values.length < 2) return null;
  const w = 220;
  const h = 48;
  const span = Math.max(1, max - min);
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (w - 8) + 4, h - 4 - ((v - min) / span) * (h - 8)]);
  const rising = values.at(-1)! >= values[0];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-12 w-full" role="img" aria-label="Diễn biến điểm qua các buổi">
      <polyline
        fill="none"
        stroke={rising ? "hsl(var(--success))" : "hsl(var(--warning))"}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
        points={pts.map((p) => p.join(",")).join(" ")}
      />
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.5} fill="hsl(var(--primary))" />)}
    </svg>
  );
}

function CriterionCard({ c, data }: { c: CriterionView; data: ProgressData }) {
  const values = data.lessons
    .map((l) => l.scores.find((s) => s.criterionId === c.id)?.value)
    .filter((v): v is number => v !== undefined);
  const last = c.monthly.at(-1);
  return (
    <Card className="p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="truncate text-sm font-semibold">{c.name}</h3>
        <span className="text-xs text-muted-foreground">{c.kind === "yesno" ? "Đạt / Chưa đạt" : `Thang ${c.minScore}–${c.maxScore}`}</span>
      </div>
      {values.length === 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">Chưa có điểm.</p>
      ) : (
        <>
          <div className="mt-2 text-2xl font-bold tabular-nums">
            {c.kind === "yesno"
              ? `${values.filter((v) => v > 0).length}/${values.length}`
              : fmt(values.reduce((a, b) => a + b, 0) / values.length)}
            <span className="ml-1 text-xs font-normal text-muted-foreground">{c.kind === "yesno" ? "buổi đạt" : "điểm TB"}</span>
          </div>
          {c.kind === "score" && <Sparkline values={values} min={c.minScore} max={c.maxScore} />}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {c.monthly.map((m) => (
              <span
                key={m.month}
                className={cn("rounded-md px-2 py-0.5 text-xs tabular-nums", m === last ? "bg-primary/10 font-medium text-primary" : "bg-muted text-muted-foreground")}
              >
                T{Number(m.month.slice(5))}/{m.month.slice(2, 4)}: {c.kind === "yesno" ? `${Math.round(m.value * 100)}%` : fmt(m.value)}
              </span>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}

export default function ProgressClient({ studentId }: { studentId: number }) {
  const { data, isLoading, isError, refetch } = useProgress(studentId);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHeader title={data ? `Tiến bộ · ${data.student.name}` : "Tiến bộ"} subtitle="Điểm theo tiêu chí và nhận xét từng buổi">
        <Button variant="outline" size="sm" asChild>
          <Link href={`/students/${studentId}`}><ChevronLeft size={14} /> Hồ sơ học sinh</Link>
        </Button>
      </PageHeader>
      <PageBody>
        {isError ? (
          <QueryErrorState message="Không tải được tiến bộ học sinh" onRetry={() => refetch()} />
        ) : isLoading || !data ? (
          <div className="grid gap-3 md:grid-cols-3">{Array.from({ length: 3 }, (_, i) => <div key={i} className="h-40 animate-pulse rounded-xl bg-muted" />)}</div>
        ) : (
          <div className="space-y-6">
            {data.criteria.length === 0 ? (
              <Card className="p-6 text-sm text-muted-foreground">
                Chưa có tiêu chí đánh giá. <Link href="/classes" className="font-medium text-primary underline">Thêm tiêu chí ở trang Lớp học</Link>.
              </Card>
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {data.criteria.map((c) => <CriterionCard key={c.id} c={c} data={data} />)}
              </div>
            )}

            <section>
              <h2 className="mb-2 text-sm font-semibold">Nhật ký buổi học</h2>
              {data.lessons.length === 0 ? (
                <Card className="p-6 text-sm text-muted-foreground">Chưa có buổi học nào được điểm danh.</Card>
              ) : (
                <Card className="divide-y divide-border">
                  {[...data.lessons].reverse().map((l, i) => (
                    <div key={`${l.date}-${i}`} className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium tabular-nums">{formatDateVN(l.date)}</span>
                        {l.className && <span className="text-xs text-muted-foreground">{l.className}</span>}
                        <AttendanceBadge status={l.status} />
                      </div>
                      {l.scores.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {l.scores.map((s) => {
                            const c = data.criteria.find((x) => x.id === s.criterionId);
                            if (!c) return null;
                            const good = c.kind === "yesno" ? s.value > 0 : s.value >= (c.minScore + c.maxScore) / 2;
                            return (
                              <span key={s.criterionId} className={cn("rounded-md px-2 py-0.5 text-xs", good ? "bg-success/10 text-success" : "bg-warning/15 text-warning-foreground")}>
                                {c.name}: {c.kind === "yesno" ? (s.value > 0 ? "Đạt" : "Chưa đạt") : s.value}
                              </span>
                            );
                          })}
                        </div>
                      )}
                      {l.comment && <p className="mt-1.5 whitespace-pre-line text-sm">{l.comment}</p>}
                      {l.note && <p className="mt-1 text-xs text-muted-foreground">{l.note}</p>}
                    </div>
                  ))}
                </Card>
              )}
            </section>
          </div>
        )}
      </PageBody>
    </div>
  );
}
