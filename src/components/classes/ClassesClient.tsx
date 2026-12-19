"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CopyPlus, Pencil, Plus, Trash2, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { QueryErrorState } from "@/components/ui/query-error";
import {
  useClasses, useCriteria, useDeleteClass, useSaveClass, type ClassItem, type Slot,
} from "@/hooks/queries/use-classroom";
import { Card, ClassDot, FieldLabel, MoneyInput, PageBody, PageHeader } from "@/components/classroom/shared";
import CriteriaEditor from "./CriteriaEditor";
import { STUDENT_COLORS } from "@/lib/student-colors";
import { formatMoneyVND, vnDayName } from "@/lib/time";
import { cn } from "@/lib/utils";
import { findSlotOverlap } from "@/lib/validations";

const inputCls =
  "h-10 w-full rounded-xl border border-input bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Monday first, the way Vietnamese timetables are written. */
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

function scheduleText(slots: Slot[]) {
  if (slots.length === 0) return "Chưa có lịch";
  const sorted = [...slots].sort(
    (a, b) => DAY_ORDER.indexOf(a.dayOfWeek) - DAY_ORDER.indexOf(b.dayOfWeek) || a.startTime.localeCompare(b.startTime)
  );
  // One entry per day, its shifts side by side: "T7 08:00–09:30, 14:00–15:30 · CN 08:00–09:30".
  const days: string[] = [];
  let lastDay: number | null = null;
  for (const s of sorted) {
    const time = `${s.startTime}–${s.endTime}`;
    if (s.dayOfWeek === lastDay) days[days.length - 1] += `, ${time}`;
    else days.push(`${vnDayName(s.dayOfWeek)} ${time}`);
    lastDay = s.dayOfWeek;
  }
  return days.join(" · ");
}

function toMinutes(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function fromMinutes(min: number) {
  const m = Math.min(Math.max(min, 0), 23 * 60 + 59);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** A second shift on the same day: starts when this one ends, same length. */
function nextShift(s: Slot): Slot {
  const length = Math.max(toMinutes(s.endTime) - toMinutes(s.startTime), 30);
  const start = toMinutes(s.endTime);
  return { dayOfWeek: s.dayOfWeek, startTime: fromMinutes(start), endTime: fromMinutes(start + length) };
}

function dayLabel(d: number) {
  return d === 0 ? "Chủ nhật" : `Thứ ${d + 1}`;
}

function ClassDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: ClassItem | null;
}) {
  const { mutate: saveClass, isPending } = useSaveClass();
  const [id, setId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [fee, setFee] = useState<number | null>(null);
  const [color, setColor] = useState<string>(STUDENT_COLORS[1].hex);
  const [slots, setSlots] = useState<Slot[]>([]);

  useEffect(() => {
    if (!open) return;
    setId(editing?.id ?? null);
    setName(editing?.name ?? "");
    setFee(editing ? Number(editing.feePerLesson) : null);
    setColor(editing?.color ?? STUDENT_COLORS[1].hex);
    setSlots(editing?.schedules.map(({ dayOfWeek, startTime, endTime }) => ({ dayOfWeek, startTime, endTime })) ?? []);
  }, [open, editing]);

  function updateSlot(i: number, patch: Partial<Slot>) {
    setSlots((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return toast.error("Nhập tên lớp");
    if (slots.some((s) => s.startTime >= s.endTime)) return toast.error("Giờ kết thúc phải sau giờ bắt đầu");
    const overlap = findSlotOverlap(slots);
    if (overlap) {
      const [a, b] = overlap;
      return toast.error(`${dayLabel(a.dayOfWeek)}: ca ${a.startTime}–${a.endTime} và ${b.startTime}–${b.endTime} bị trùng giờ`);
    }
    saveClass(
      { id: id ?? undefined, input: { name: name.trim(), feePerLesson: fee ?? 0, color, schedules: slots } },
      {
        onSuccess: (saved) => {
          if (id) {
            toast.success("Đã lưu lớp");
            onOpenChange(false);
          } else {
            toast.success("Đã tạo lớp. Thêm tiêu chí đánh giá bên dưới nếu cần.");
            setId(saved.id);
          }
        },
        onError: (err) => toast.error(err.message),
      }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="md:max-w-2xl md:max-h-[92dvh] md:overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{id ? "Sửa lớp" : "Tạo lớp mới"}</DialogTitle>
          <DialogDescription>Lịch cố định hằng tuần tạo ra các buổi học trong lịch dạy và màn điểm danh.</DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <FieldLabel htmlFor="class-name">Tên lớp</FieldLabel>
              <input id="class-name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="IELTS Intensive" />
            </div>
            <div>
              <FieldLabel htmlFor="class-fee">Học phí mỗi buổi</FieldLabel>
              <MoneyInput id="class-fee" value={fee} onChange={setFee} placeholder="400.000" />
            </div>
          </div>

          <div>
            <FieldLabel>Màu lớp</FieldLabel>
            <div className="flex flex-wrap gap-2">
              {STUDENT_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  aria-label={`Màu ${c.hex}`}
                  onClick={() => setColor(c.hex)}
                  className={cn("h-7 w-7 rounded-full border-2", color === c.hex ? "border-foreground" : "border-white")}
                  style={{ background: c.hex }}
                />
              ))}
            </div>
          </div>

          <div className="min-w-0">
            <FieldLabel>Lịch học hằng tuần</FieldLabel>
            <div className="space-y-2">
              {slots.map((s, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2 rounded-xl border border-border p-2 sm:flex-nowrap sm:border-0 sm:p-0">
                  <select
                    aria-label="Thứ"
                    className="h-10 min-w-0 flex-1 rounded-xl border border-input bg-white px-2 text-sm sm:flex-none"
                    value={s.dayOfWeek}
                    onChange={(e) => updateSlot(i, { dayOfWeek: Number(e.target.value) })}
                  >
                    {DAY_ORDER.map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}
                  </select>
                  {/* Times get their own line on phones so the inputs stay readable. */}
                  <div className="order-last flex w-full items-center gap-2 sm:order-none sm:w-auto sm:flex-1">
                    <input aria-label="Bắt đầu" type="time" className="h-10 min-w-0 flex-1 rounded-xl border border-input bg-white px-2 text-sm" value={s.startTime} onChange={(e) => updateSlot(i, { startTime: e.target.value })} />
                    <span className="text-muted-foreground">–</span>
                    <input aria-label="Kết thúc" type="time" className="h-10 min-w-0 flex-1 rounded-xl border border-input bg-white px-2 text-sm" value={s.endTime} onChange={(e) => updateSlot(i, { endTime: e.target.value })} />
                  </div>
                  <button
                    type="button"
                    aria-label="Thêm ca cùng ngày"
                    title="Thêm ca cùng ngày"
                    onClick={() => setSlots((x) => [...x.slice(0, i + 1), nextShift(s), ...x.slice(i + 1)])}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-primary hover:bg-muted"
                  >
                    <CopyPlus size={16} />
                  </button>
                  <button type="button" aria-label="Xoá buổi" onClick={() => setSlots((x) => x.filter((_, j) => j !== i))} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
                    <X size={16} />
                  </button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const last = slots.at(-1);
                  setSlots((x) => [...x, last ? { ...last, dayOfWeek: (last.dayOfWeek + 2) % 7 } : { dayOfWeek: 1, startTime: "18:00", endTime: "19:30" }]);
                }}
              >
                <Plus size={14} /> Thêm buổi trong tuần
              </Button>
              {slots.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  Dạy 2 ca trong một ngày? Bấm <CopyPlus size={12} className="inline align-[-2px]" /> ở ngày đó để thêm ca.
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Đóng</Button>
            <Button type="submit" disabled={isPending}>{id ? "Lưu lớp" : "Tạo lớp"}</Button>
          </div>
        </form>

        {id && (
          <div className="border-t border-border pt-4">
            <h3 className="mb-1 text-sm font-semibold">Tiêu chí đánh giá riêng của lớp</h3>
            <p className="mb-3 text-xs text-muted-foreground">Chấm cho từng học sinh có mặt ở màn điểm danh. Tiêu chí chung cho mọi lớp nằm ở trang Lớp học.</p>
            <CriteriaEditor classId={id} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function ClassesClient({ openNew = false }: { openNew?: boolean }) {
  const { data: classes, isLoading, isError, refetch } = useClasses();
  const { data: criteria } = useCriteria();
  const { mutate: deleteClass } = useDeleteClass();
  const [dialogOpen, setDialogOpen] = useState(openNew);
  const [editing, setEditing] = useState<ClassItem | null>(null);
  const [toDelete, setToDelete] = useState<ClassItem | null>(null);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHeader title="Lớp học" subtitle={classes ? `${classes.length} lớp` : undefined}>
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }}><Plus size={16} /> Tạo lớp</Button>
      </PageHeader>

      <PageBody>
        {isError ? (
          <QueryErrorState message="Không tải được danh sách lớp" onRetry={() => refetch()} />
        ) : isLoading || !classes ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => <div key={i} className="h-36 animate-pulse rounded-xl bg-muted" />)}
          </div>
        ) : classes.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted-foreground">
            Chưa có lớp nào. Tạo lớp với học phí mỗi buổi và lịch học hằng tuần để bắt đầu điểm danh.
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {classes.map((c) => {
              const own = (criteria ?? []).filter((x) => x.classId === c.id && x.active).length;
              return (
                <Card key={c.id} className="flex flex-col p-4">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <ClassDot color={c.color} />
                      <h2 className="truncate font-semibold">{c.name}</h2>
                    </div>
                    <div className="flex gap-1">
                      <button type="button" aria-label="Sửa lớp" onClick={() => { setEditing(c); setDialogOpen(true); }} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
                        <Pencil size={15} />
                      </button>
                      <button type="button" aria-label="Xoá lớp" onClick={() => setToDelete(c)} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  <div className="text-lg font-bold tabular-nums">
                    {formatMoneyVND(c.feePerLesson)}<span className="text-sm font-normal text-muted-foreground"> / buổi</span>
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">{scheduleText(c.schedules)}</div>
                  <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><Users size={13} /> {c.students.length} học sinh</span>
                    <span>{own} tiêu chí riêng</span>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        <Card className="mt-6 p-4">
          <h2 className="mb-1 text-sm font-semibold">Tiêu chí đánh giá chung</h2>
          <p className="mb-3 text-xs text-muted-foreground">Áp dụng cho mọi lớp, cộng thêm tiêu chí riêng của từng lớp.</p>
          <CriteriaEditor classId={null} />
        </Card>
      </PageBody>

      <ClassDialog open={dialogOpen} onOpenChange={setDialogOpen} editing={editing} />

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá lớp {toDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Lớp sẽ không còn trong lịch dạy. Điểm danh và học phí đã ghi vẫn được giữ trong báo cáo và phiếu học phí. Học sinh của lớp sẽ chuyển sang “chưa xếp lớp”.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => toDelete && deleteClass(toDelete.id, {
                onSuccess: () => toast.success("Đã xoá lớp"),
                onError: (e) => toast.error(e.message),
              })}
            >
              Xoá lớp
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
