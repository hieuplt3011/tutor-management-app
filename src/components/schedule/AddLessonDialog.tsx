"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FieldLabel } from "@/components/classroom/shared";
import { useClasses, useUpsertLesson } from "@/hooks/queries/use-classroom";

const inputCls =
  "h-10 w-full rounded-xl border border-input bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Add a one-off (extra) lesson for a class. */
export default function AddLessonDialog({
  open,
  onOpenChange,
  defaultDate,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  defaultDate: string;
}) {
  const { data: classes } = useClasses();
  const { mutate, isPending } = useUpsertLesson();
  const [classId, setClassId] = useState<number | null>(null);
  const [date, setDate] = useState(defaultDate);
  const [startTime, setStart] = useState("18:00");
  const [endTime, setEnd] = useState("19:30");
  const [note, setNote] = useState("");

  // Reset only when the dialog opens, not on every background refetch.
  const wasOpen = useRef(false);
  useEffect(() => {
    const opening = open && !wasOpen.current;
    wasOpen.current = open;
    if (opening) {
      setDate(defaultDate);
      setNote("");
      const first = classes?.[0];
      setClassId((cur) => cur ?? first?.id ?? null);
      const slot = first?.schedules[0];
      if (slot) {
        setStart(slot.startTime);
        setEnd(slot.endTime);
      }
    }
  }, [open, defaultDate, classes]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!classId) return toast.error("Chọn lớp");
    if (startTime >= endTime) return toast.error("Giờ kết thúc phải sau giờ bắt đầu");
    mutate(
      { classId, date, startTime, endTime, status: "extra", note: note || null },
      {
        onSuccess: () => {
          toast.success("Đã thêm buổi học");
          onOpenChange(false);
        },
        onError: (err) => toast.error(err.message),
      }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Thêm buổi học</DialogTitle>
          <DialogDescription>Buổi học bù hoặc học thêm ngoài lịch cố định.</DialogDescription>
        </DialogHeader>
        {classes && classes.length === 0 ? (
          <p className="text-sm text-muted-foreground">Hãy tạo lớp trước.</p>
        ) : (
          <form onSubmit={submit} className="grid gap-3">
            <div>
              <FieldLabel htmlFor="lesson-class">Lớp</FieldLabel>
              <select id="lesson-class" className={inputCls} value={classId ?? ""} onChange={(e) => setClassId(Number(e.target.value))}>
                {classes?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="lesson-date">Ngày</FieldLabel>
              <input id="lesson-date" type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="lesson-start">Bắt đầu</FieldLabel>
                <input id="lesson-start" type="time" className={inputCls} value={startTime} onChange={(e) => setStart(e.target.value)} required />
              </div>
              <div>
                <FieldLabel htmlFor="lesson-end">Kết thúc</FieldLabel>
                <input id="lesson-end" type="time" className={inputCls} value={endTime} onChange={(e) => setEnd(e.target.value)} required />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="lesson-note">Ghi chú</FieldLabel>
              <input id="lesson-note" className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Học bù ngày 1/1" />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Huỷ</Button>
              <Button type="submit" disabled={isPending}>Thêm buổi</Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
