"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FieldLabel, MoneyInput } from "@/components/classroom/shared";
import { useCreateStudent } from "@/hooks/queries/use-students";
import { useClasses } from "@/hooks/queries/use-classroom";
import { formatMoneyVND } from "@/lib/time";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onCreated: () => void;
  /** Stay on the current screen instead of opening the new student's profile. */
  stayOnPage?: boolean;
  defaultClassId?: number | null;
}

const inputCls =
  "h-10 w-full rounded-xl border border-input bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const EMPTY = {
  name: "",
  classId: null as number | null,
  feePerLesson: null as number | null,
  parentName: "",
  parentPhone: "",
  phone: "",
  subject: "english" as "english" | "chinese",
};

export default function AddStudentDialog({ open, onOpenChange, onCreated, stayOnPage = false, defaultClassId = null }: Props) {
  const router = useRouter();
  const { data: classes } = useClasses();
  const [form, setForm] = useState(EMPTY);
  const { mutate: createStudent, isPending: saving } = useCreateStudent();

  // Reset only when the dialog opens: a background refetch of classes must not wipe what was typed.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open && !wasOpen.current) setForm({ ...EMPTY, classId: defaultClassId ?? classes?.[0]?.id ?? null });
    wasOpen.current = open;
  }, [open, defaultClassId, classes]);

  const cls = classes?.find((c) => c.id === form.classId);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Tên học sinh không được trống");
      return;
    }
    createStudent(
      {
        name: form.name.trim(),
        phone: form.phone,
        subject: form.subject,
        address: "",
        type: "offline",
        birthday: "",
        notes: "",
        parentName: form.parentName,
        parentPhone: form.parentPhone,
        classId: form.classId,
        feePerLesson: form.feePerLesson,
      },
      {
        onSuccess: (student) => {
          toast.success("Đã thêm học sinh");
          onCreated();
          if (!stayOnPage) router.push(`/students/${student.id}`);
        },
        onError: (err) => toast.error(err.message || "Thêm học sinh thất bại"),
      }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Thêm học sinh mới</DialogTitle>
          <DialogDescription>Học phí lấy theo lớp, trừ khi bạn nhập học phí riêng.</DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="grid gap-3">
          <div>
            <FieldLabel htmlFor="st-name">Họ và tên <span className="text-destructive">*</span></FieldLabel>
            <input id="st-name" className={inputCls} placeholder="Nguyễn Huyền Trang" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="st-class">Lớp</FieldLabel>
              <select
                id="st-class"
                className={inputCls}
                value={form.classId ?? ""}
                onChange={(e) => setForm({ ...form, classId: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">Chưa xếp lớp</option>
                {classes?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="st-fee">Học phí riêng mỗi buổi</FieldLabel>
              <MoneyInput
                id="st-fee"
                value={form.feePerLesson}
                onChange={(v) => setForm({ ...form, feePerLesson: v })}
                placeholder={cls ? `Theo lớp: ${formatMoneyVND(cls.feePerLesson)}` : "Không bắt buộc"}
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="st-parent">Phụ huynh</FieldLabel>
              <input id="st-parent" className={inputCls} placeholder="Chị Lan" value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} />
            </div>
            <div>
              <FieldLabel htmlFor="st-parent-phone">SĐT phụ huynh</FieldLabel>
              <input id="st-parent-phone" inputMode="tel" className={inputCls} placeholder="0901 234 567" value={form.parentPhone} onChange={(e) => setForm({ ...form, parentPhone: e.target.value })} />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="st-phone">SĐT học sinh</FieldLabel>
              <input id="st-phone" inputMode="tel" className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <FieldLabel htmlFor="st-subject">Môn học</FieldLabel>
              <select id="st-subject" className={inputCls} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value as "english" | "chinese" })}>
                <option value="english">Tiếng Anh</option>
                <option value="chinese">Tiếng Trung</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Huỷ</Button>
            <Button type="submit" disabled={saving}>{saving ? "Đang lưu..." : "Thêm học sinh"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
