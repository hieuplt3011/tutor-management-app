"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Ban, CheckCheck, ChevronDown, ChevronLeft, ChevronRight, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { QueryErrorState } from "@/components/ui/query-error";
import {
  useAttendanceDay, useDeleteLesson, useSaveAttendance, useUpsertLesson,
  type AttendanceLesson, type AttendanceMark, type LessonRef,
} from "@/hooks/queries/use-classroom";
import { Card, ClassDot, FieldLabel, PageBody, PageHeader } from "@/components/classroom/shared";
import AddLessonDialog from "@/components/schedule/AddLessonDialog";
import type { AttendanceStatus } from "@/lib/fees";
import { addDaysStr, formatDateVN, formatMoneyVND, todayVN, vnDayName, vnWeekday } from "@/lib/time";
import { cn } from "@/lib/utils";

const STATUS_BUTTONS: Array<{ status: AttendanceStatus; label: string; on: string }> = [
  { status: "present", label: "Có mặt", on: "bg-success text-white border-success" },
  { status: "excused", label: "Vắng phép", on: "bg-warning text-white border-warning" },
  { status: "unexcused", label: "Vắng KP", on: "bg-destructive text-white border-destructive" },
];

function lessonRef(l: AttendanceLesson): LessonRef {
  return { classId: l.classId, date: l.date, startTime: l.startTime, endTime: l.endTime };
}

function AssessmentPanel({
  lesson,
  studentId,
  mark,
}: {
  lesson: AttendanceLesson;
  studentId: number;
  mark: AttendanceMark;
}) {
  const { mutate: save, isPending } = useSaveAttendance();
  const initialScores = () => Object.fromEntries(mark.scores.map((s) => [s.criterionId, s.value])) as Record<number, number>;
  const [scores, setScores] = useState<Record<number, number | null>>(initialScores);
  const [comment, setComment] = useState(mark.comment ?? "");
  const [note, setNote] = useState(mark.note ?? "");

  useEffect(() => {
    setScores(initialScores());
    setComment(mark.comment ?? "");
    setNote(mark.note ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the saved mark changes
  }, [mark]);

  function submit() {
    save(
      {
        lesson: lessonRef(lesson),
        entries: [
          {
            studentId,
            status: mark.status,
            comment,
            note,
            scores: lesson.criteria.map((c) => ({ criterionId: c.id, value: scores[c.id] ?? null })),
          },
        ],
      },
      { onSuccess: () => toast.success("Đã lưu đánh giá"), onError: (e) => toast.error(e.message) }
    );
  }

  return (
    <div className="space-y-3 border-t border-border bg-muted/30 px-4 py-3">
      {lesson.criteria.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Lớp chưa có tiêu chí đánh giá.{" "}
          <Link href="/classes" className="font-medium text-primary underline">Thêm tiêu chí</Link>
        </p>
      ) : (
        <div className="space-y-2.5">
          {lesson.criteria.map((c) => {
            const v = scores[c.id] ?? null;
            const options =
              c.kind === "yesno"
                ? [{ value: 1, label: "Đạt" }, { value: 0, label: "Chưa đạt" }]
                : Array.from({ length: c.maxScore - c.minScore + 1 }, (_, i) => ({ value: c.minScore + i, label: String(c.minScore + i) }));
            return (
              <div key={c.id} className="flex flex-wrap items-center gap-2">
                <span className="w-32 shrink-0 text-sm">{c.name}</span>
                <div className="flex flex-wrap gap-1">
                  {options.map((o) => {
                    const on = v === o.value;
                    const good = c.kind === "yesno" ? o.value === 1 : true;
                    return (
                      <button
                        key={o.value}
                        type="button"
                        onClick={() => setScores((s) => ({ ...s, [c.id]: on ? null : o.value }))}
                        className={cn(
                          "h-8 min-w-8 rounded-lg border px-2 text-sm font-medium transition-colors",
                          on
                            ? good
                              ? c.kind === "yesno" ? "border-success bg-success text-white" : "border-primary bg-primary text-white"
                              : "border-warning bg-warning text-white"
                            : "border-border bg-white text-foreground hover:bg-secondary"
                        )}
                      >
                        {o.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <div>
        <FieldLabel>Nhận xét buổi học</FieldLabel>
        <Textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Hôm nay con làm tốt..., cần luyện thêm..." />
      </div>
      <div>
        <FieldLabel>Ghi chú điểm danh</FieldLabel>
        <input
          className="h-9 w-full rounded-lg border border-input bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ví dụ: đến muộn 15 phút"
        />
      </div>
      <Button size="sm" onClick={submit} disabled={isPending}>Lưu đánh giá</Button>
    </div>
  );
}

function LessonCard({ lesson }: { lesson: AttendanceLesson }) {
  const { mutate: save, isPending } = useSaveAttendance();
  const { mutate: upsertLesson, isPending: changingLesson } = useUpsertLesson();
  const { mutate: deleteLesson } = useDeleteLesson();
  const [open, setOpen] = useState<number | null>(null);
  const cancelled = lesson.status === "cancelled";
  const hasMarks = lesson.students.some((s) => s.attendance);

  function mark(studentId: number, status: AttendanceStatus | null) {
    save(
      { lesson: lessonRef(lesson), entries: [{ studentId, status }] },
      { onError: (e) => toast.error(e.message) }
    );
    if (status !== "present" && open === studentId) setOpen(null);
  }

  function markAllPresent() {
    const entries = lesson.students
      .filter((s) => !s.deleted && !s.attendance)
      .map((s) => ({ studentId: s.id, status: "present" as const }));
    if (entries.length === 0) return;
    save({ lesson: lessonRef(lesson), entries }, {
      onSuccess: () => toast.success(`Đã điểm danh ${entries.length} học sinh`),
      onError: (e) => toast.error(e.message),
    });
  }

  const presentCount = lesson.students.filter((s) => s.attendance?.status === "present").length;
  const unassessed = lesson.students.filter(
    (s) => s.attendance?.status === "present" && s.attendance.scores.length === 0 && !s.attendance.comment
  ).length;

  return (
    <Card className={cn("overflow-hidden", cancelled && "opacity-70")}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <ClassDot color={lesson.class.color} />
            <span className="truncate font-semibold">{lesson.class.name}</span>
            {lesson.status === "extra" && <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">Buổi thêm</span>}
            {cancelled && <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">Đã huỷ</span>}
          </div>
          <div className="mt-0.5 text-xs text-muted-foreground">
            {lesson.startTime} – {lesson.endTime} · {presentCount}/{lesson.students.length} có mặt
            {unassessed > 0 && <span className="ml-1 font-medium text-warning-foreground">· {unassessed} chưa đánh giá</span>}
            {lesson.note && <> · {lesson.note}</>}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {!cancelled && lesson.students.length > 0 && (
            <Button size="sm" variant="outline" onClick={markAllPresent} disabled={isPending}>
              <CheckCheck size={14} /> Có mặt tất cả
            </Button>
          )}
          {cancelled ? (
            lesson.fromSlot && (
              <Button size="sm" variant="ghost" disabled={changingLesson} onClick={() => upsertLesson({ ...lessonRef(lesson), status: "scheduled" })}>
                <RotateCcw size={14} /> Khôi phục
              </Button>
            )
          ) : lesson.status === "extra" && lesson.id && !hasMarks ? (
            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteLesson(lesson.id!, { onError: (e) => toast.error(e.message) })}>
              <Trash2 size={14} /> Xoá buổi
            </Button>
          ) : (
            !hasMarks && (
              <Button
                size="sm"
                variant="ghost"
                className="text-muted-foreground"
                disabled={changingLesson}
                onClick={() => {
                  const reason = window.prompt("Lý do huỷ buổi (không bắt buộc)", "") ?? null;
                  if (reason === null) return;
                  upsertLesson({ ...lessonRef(lesson), status: "cancelled", note: reason || null });
                }}
              >
                <Ban size={14} /> Huỷ buổi
              </Button>
            )
          )}
        </div>
      </div>

      {lesson.students.length === 0 ? (
        <p className="px-4 py-4 text-sm text-muted-foreground">
          Lớp chưa có học sinh. <Link href="/students" className="font-medium text-primary underline">Thêm học sinh vào lớp</Link>
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {lesson.students.map((s) => {
            const status = s.attendance?.status ?? null;
            const expanded = open === s.id && status === "present";
            return (
              <li key={s.id}>
                <div className="flex flex-wrap items-center gap-2 px-4 py-2.5">
                  <button
                    type="button"
                    disabled={status !== "present"}
                    onClick={() => setOpen(expanded ? null : s.id)}
                    className="flex min-w-[140px] flex-1 items-center gap-1.5 text-left disabled:cursor-default"
                  >
                    <span className="truncate text-sm font-medium">{s.name}</span>
                    {s.deleted && <span className="text-xs text-muted-foreground">(đã xoá)</span>}
                    {status === "present" && (
                      <ChevronDown size={16} className={cn("shrink-0 text-muted-foreground transition-transform", expanded && "rotate-180")} />
                    )}
                    {status === "present" && s.attendance!.scores.length + (s.attendance!.comment ? 1 : 0) === 0 && (
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-warning" title="Chưa đánh giá" />
                    )}
                  </button>
                  <div className="flex gap-1">
                    {STATUS_BUTTONS.map((b) => (
                      <button
                        key={b.status}
                        type="button"
                        disabled={cancelled || isPending}
                        onClick={() => mark(s.id, status === b.status ? null : b.status)}
                        className={cn(
                          "h-8 rounded-lg border px-2.5 text-xs font-medium transition-colors disabled:opacity-50",
                          status === b.status ? b.on : "border-border bg-white text-muted-foreground hover:bg-muted"
                        )}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>
                {expanded && <AssessmentPanel lesson={lesson} studentId={s.id} mark={s.attendance!} />}
              </li>
            );
          })}
        </ul>
      )}
      {lesson.students.some((s) => s.attendance) && (
        <div className="border-t border-border px-4 py-2 text-right text-xs text-muted-foreground">
          Học phí buổi này:{" "}
          <span className="font-medium text-foreground">
            {formatMoneyVND(lesson.students.reduce((sum, s) => sum + (s.attendance?.status === "present" ? s.attendance.fee : 0), 0))}
          </span>
        </div>
      )}
    </Card>
  );
}

export default function AttendanceClient({ initialDate }: { initialDate?: string }) {
  const today = todayVN();
  const [date, setDate] = useState(initialDate ?? today);
  const [adding, setAdding] = useState(false);
  const { data, isLoading, isError, refetch } = useAttendanceDay(date);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHeader title="Điểm danh" subtitle={`${vnDayName(vnWeekday(date))}, ${formatDateVN(date)}`}>
        <div className="flex items-center gap-1 rounded-xl border border-border bg-white p-1">
          <button type="button" aria-label="Ngày trước" onClick={() => setDate(addDaysStr(date, -1))} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
            <ChevronLeft size={16} />
          </button>
          <input
            type="date"
            aria-label="Chọn ngày"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="h-8 rounded-lg px-1 text-sm"
          />
          <button type="button" aria-label="Ngày sau" onClick={() => setDate(addDaysStr(date, 1))} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
            <ChevronRight size={16} />
          </button>
        </div>
        {date !== today && <Button variant="outline" size="sm" onClick={() => setDate(today)}>Hôm nay</Button>}
        <Button size="sm" onClick={() => setAdding(true)}><Plus size={14} /> Buổi thêm</Button>
      </PageHeader>

      <PageBody>
        {isError ? (
          <QueryErrorState message="Không tải được buổi học" onRetry={() => refetch()} />
        ) : isLoading || !data ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }, (_, i) => <div key={i} className="h-40 animate-pulse rounded-xl bg-muted" />)}
          </div>
        ) : data.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted-foreground">
            Không có buổi học nào ngày này.{" "}
            <Link href="/classes" className="font-medium text-primary underline">Xếp lịch lớp</Link> hoặc thêm buổi học thêm.
          </Card>
        ) : (
          <div className="mx-auto max-w-3xl space-y-4">
            {data.map((l) => <LessonCard key={`${l.classId}-${l.startTime}`} lesson={l} />)}
          </div>
        )}
      </PageBody>

      <AddLessonDialog open={adding} onOpenChange={setAdding} defaultDate={date} />
    </div>
  );
}
