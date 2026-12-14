"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CalendarDays, CircleDollarSign, Plus, Search, Sun, Users, Wallet } from "lucide-react";
import { useBillingSettings, useDashboard } from "@/hooks/queries/use-classroom";
import { QueryErrorState } from "@/components/ui/query-error";
import { Button } from "@/components/ui/button";
import AddStudentDialog from "@/components/students/AddStudentDialog";
import FeeSlipDialog from "@/components/slips/FeeSlipDialog";
import {
  AttendanceBadge, Card, ClassDot, MonthPicker, PageBody, PageHeader, PaidBadge, periodLabel,
} from "@/components/classroom/shared";
import { periodOf } from "@/lib/lessons";
import { formatDateVN, formatMoneyVND, todayVN, vnDayName, vnWeekday } from "@/lib/time";
import { cn } from "@/lib/utils";

function Tile({
  icon: Icon,
  label,
  value,
  tone,
  hint,
  className,
}: {
  className?: string;
  icon: typeof Users;
  label: string;
  value: string;
  tone: "blue" | "green" | "yellow" | "slate";
  hint?: string;
}) {
  const tones = {
    blue: "bg-primary/10 text-primary",
    green: "bg-success/10 text-success",
    yellow: "bg-warning/15 text-warning-foreground",
    slate: "bg-muted text-muted-foreground",
  };
  return (
    <Card className={cn("p-4", className)}>
      <div className="mb-3 flex items-center gap-2">
        <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", tones[tone])}>
          <Icon size={17} />
        </span>
        <span className="truncate text-xs font-medium text-muted-foreground">{label}</span>
      </div>
      <div className="truncate text-lg font-bold tabular-nums text-foreground md:text-2xl">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </Card>
  );
}

export default function DashboardClient() {
  const today = todayVN();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [q, setQ] = useState("");
  const [classFilter, setClassFilter] = useState<string>("all");
  const [slipFor, setSlipFor] = useState<number | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const { data: billing } = useBillingSettings();
  const billingDay = billing?.billingDay ?? 1;
  // Open on the fee period that contains today once the start day is known,
  // unless the user has already moved the picker.
  const picked = useRef(false);
  useEffect(() => {
    if (billing && !picked.current) setMonth(periodOf(today, billing.billingDay));
  }, [billing, today]);
  const pickMonth = (m: string) => {
    picked.current = true;
    setMonth(m);
  };
  const { data, isLoading, isError, refetch } = useDashboard(month);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (data?.rows ?? []).filter(
      (r) =>
        (classFilter === "all" ||
          (classFilter === "none" ? r.classId === null : String(r.classId) === classFilter)) &&
        (!needle || r.name.toLowerCase().includes(needle))
    );
  }, [data, q, classFilter]);

  const isCurrentMonth = month === periodOf(today, billingDay);
  const tiles = data?.tiles;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHeader title="Tổng quan" subtitle={`${vnDayName(vnWeekday(today))}, ${formatDateVN(today)}`}>
        <MonthPicker month={month} onChange={pickMonth} billingDay={billingDay} />
      </PageHeader>

      <PageBody>
        {isError ? (
          <div className="flex h-full items-center justify-center">
            <QueryErrorState message="Không tải được dữ liệu tổng quan" onRetry={() => refetch()} />
          </div>
        ) : (
          <>
            <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
              <Tile icon={Users} label="Học sinh" value={tiles ? String(tiles.students) : "…"} tone="blue" />
              <Tile
                icon={CalendarDays}
                label={`Tổng năm ${month.slice(0, 4)}`}
                value={tiles ? formatMoneyVND(tiles.year) : "…"}
                tone="slate"
                hint={billingDay === 1 ? `Tháng 1 – ${Number(month.slice(5))}` : `Kỳ tháng 1 – ${Number(month.slice(5))}`}
              />
              <Tile
                icon={CircleDollarSign}
                label={periodLabel(month, billingDay)}
                value={tiles ? formatMoneyVND(tiles.month) : "…"}
                tone="blue"
              />
              <Tile icon={Sun} label="Hôm nay" value={tiles ? formatMoneyVND(tiles.today) : "…"} tone="green" />
              <Tile
                icon={Wallet}
                label="Chưa thu"
                value={tiles ? formatMoneyVND(tiles.unpaid) : "…"}
                tone="yellow"
                className="col-span-2 lg:col-span-1"
                hint={tiles ? `${tiles.unpaidCount} học sinh · ${periodLabel(month, billingDay)}` : undefined}
              />
            </div>

            <div className="mb-3 flex flex-wrap items-center gap-2">
              <div className="relative min-w-[180px] flex-1">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  className="h-10 w-full rounded-xl border border-input bg-white pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  placeholder="Tìm học sinh..."
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </div>
              <select
                aria-label="Lọc theo lớp"
                className="h-10 rounded-xl border border-input bg-white px-3 text-sm"
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
              >
                <option value="all">Tất cả lớp</option>
                {data?.classes.map((c) => (
                  <option key={c.id} value={String(c.id)}>{c.name}</option>
                ))}
                <option value="none">Chưa xếp lớp</option>
              </select>
              <Button variant="outline" asChild>
                <Link href="/classes?new=1"><Plus size={16} /> Lớp</Link>
              </Button>
              <Button onClick={() => setAddOpen(true)}><Plus size={16} /> Học sinh</Button>
            </div>

            <Card className="overflow-hidden">
              {isLoading || !data ? (
                <div className="space-y-2 p-4">
                  {Array.from({ length: 5 }, (_, i) => (
                    <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" />
                  ))}
                </div>
              ) : rows.length === 0 ? (
                <div className="p-8 text-center text-sm text-muted-foreground">
                  {data.rows.length === 0
                    ? "Chưa có học sinh. Hãy tạo lớp rồi thêm học sinh vào lớp."
                    : "Không có học sinh khớp bộ lọc."}
                </div>
              ) : (
                <>
                  <table className="hidden w-full text-sm md:table">
                    <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
                      <tr>
                        <th className="px-4 py-2.5 font-medium">Học sinh</th>
                        <th className="px-4 py-2.5 font-medium">Lớp</th>
                        {isCurrentMonth && <th className="px-4 py-2.5 font-medium">Hôm nay</th>}
                        <th className="px-4 py-2.5 text-right font-medium">Buổi</th>
                        <th className="px-4 py-2.5 text-right font-medium">Học phí/buổi</th>
                        <th className="px-4 py-2.5 text-right font-medium">Học phí</th>
                        <th className="px-4 py-2.5 font-medium">Thu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr
                          key={r.id}
                          onClick={() => setSlipFor(r.id)}
                          className="cursor-pointer border-t border-border hover:bg-secondary/60"
                        >
                          <td className="px-4 py-3 font-medium">
                            {r.name}
                            {r.deleted && <span className="ml-2 text-xs text-muted-foreground">(đã xoá)</span>}
                          </td>
                          <td className="px-4 py-3">
                            {r.className ? (
                              <span className="inline-flex items-center gap-1.5"><ClassDot color={r.classColor} />{r.className}</span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          {isCurrentMonth && <td className="px-4 py-3"><AttendanceBadge status={r.todayStatus} /></td>}
                          <td className="px-4 py-3 text-right tabular-nums">{r.lessons}</td>
                          <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">{formatMoneyVND(r.feePerLesson)}</td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatMoneyVND(r.total)}</td>
                          <td className="px-4 py-3"><PaidBadge paid={r.paid} empty={r.total === 0} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <ul className="divide-y divide-border md:hidden">
                    {rows.map((r) => (
                      <li key={r.id}>
                        <button type="button" onClick={() => setSlipFor(r.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-medium">{r.name}</div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                              {r.className && <><ClassDot color={r.classColor} /><span className="truncate">{r.className}</span><span>·</span></>}
                              <span>{r.lessons} buổi</span>
                              {isCurrentMonth && r.todayStatus && <AttendanceBadge status={r.todayStatus} />}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-semibold tabular-nums">{formatMoneyVND(r.total)}</div>
                            <PaidBadge paid={r.paid} empty={r.total === 0} />
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Card>
          </>
        )}
      </PageBody>

      <FeeSlipDialog studentId={slipFor} month={month} onOpenChange={(open) => !open && setSlipFor(null)} />
      <AddStudentDialog open={addOpen} onOpenChange={setAddOpen} onCreated={() => setAddOpen(false)} stayOnPage />
    </div>
  );
}
