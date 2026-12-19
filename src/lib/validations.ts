import { z } from "zod";

/** A real calendar date, not just the YYYY-MM-DD shape: "2026-13-45" is rejected. */
export const dateStr = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Định dạng YYYY-MM-DD")
  .refine((v) => {
    const [y, m, d] = v.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }, "Ngày không hợp lệ");

/** A real clock time: the plain \d{2}:\d{2} shape would accept "25:99". */
export const timeStr = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Định dạng HH:mm (00:00–23:59)");

/** Whole đồng, at most 15 digits (DECIMAL(15,0)). */
export const money = z.number().int("Số tiền phải là số nguyên").min(0, "Số tiền không được âm").max(999_999_999_999);

export const monthStr = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Định dạng YYYY-MM");

export const studentSchema = z.object({
  name: z.string().min(1, "Tên học sinh không được trống"),
  phone: z.string().optional(),
  birthday: z.preprocess(
    (val) => (!val || val === "Invalid date" ? null : val),
    dateStr.nullable().optional()
  ),
  subject: z.enum(["english", "chinese"]),
  address: z.string().optional(),
  notes: z.string().optional(),
  parentName: z.string().optional(),
  parentPhone: z.string().optional(),
  color: z.string().nullable().optional(),
  type: z.enum(["offline", "online"]).default("offline"),
  classId: z.number().int().positive().nullable().optional(),
  feePerLesson: money.nullable().optional(),
});

export const scheduleSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: timeStr,
  endTime: timeStr,
});

type WeeklySlot = { dayOfWeek: number; startTime: string; endTime: string };

/**
 * First pair of weekly slots that overlap on the same day, or null. A class may have several
 * shifts on one day (e.g. 08:00–09:30 and 14:00–15:30) as long as their times don't overlap;
 * back-to-back shifts (one ends 09:30, the next starts 09:30) are fine.
 */
export function findSlotOverlap<T extends WeeklySlot>(slots: T[]): [T, T] | null {
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      const a = slots[i];
      const b = slots[j];
      if (a.dayOfWeek === b.dayOfWeek && a.startTime < b.endTime && b.startTime < a.endTime) return [a, b];
    }
  }
  return null;
}

export const billSchema = z.object({
  studentId: z.number().int().positive(),
  sessionCount: z.number().int().positive("Số buổi phải lớn hơn 0"),
  totalAmount: z.number().positive("Số tiền phải lớn hơn 0"),
  startDate: dateStr,
  notes: z.string().optional(),
  sessions: z.array(
    z.object({
      scheduledDate: dateStr,
      startTime: timeStr,
      endTime: timeStr,
    })
  ),
});

export const billUpdateSchema = z.object({
  totalAmount: z.number().positive("Số tiền phải lớn hơn 0").optional(),
  notes: z.string().nullable().optional(),
});

export const sessionCreateSchema = z.object({
  scheduledDate: dateStr,
  startTime: timeStr,
  endTime: timeStr,
});

export const sessionUpdateSchema = z.object({
  isAttended: z.boolean().optional(),
  scheduledDate: dateStr.optional(),
  startTime: timeStr.optional(),
  endTime: timeStr.optional(),
  notes: z.string().nullable().optional(),
});

export const scheduleUpdateSchema = z.object({
  scheduleId: z.number().int().positive(),
  startTime: timeStr,
  endTime: timeStr,
});

export const scheduleDeleteSchema = z.object({
  scheduleId: z.number().int().positive(),
});

/** Shape of a browser PushSubscription. The endpoint is later called server-side
 *  by web-push, so it must be a real HTTPS push-service URL, not arbitrary JSON. */
export const pushSubscriptionSchema = z.object({
  endpoint: z.string().url("Endpoint không hợp lệ").startsWith("https://", "Endpoint phải dùng HTTPS"),
  expirationTime: z.number().nullable().optional(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

export const profileSchema = z.object({
  name: z.string().min(1, "Tên không được để trống").max(120),
});

export const notificationSettingsSchema = z.object({
  notificationsEnabled: z.boolean(),
});

export const classSchema = z.object({
  name: z.string().trim().min(1, "Tên lớp không được trống").max(120),
  feePerLesson: money,
  color: z.string().nullable().optional(),
  schedules: z
    .array(scheduleSchema.refine((s) => s.startTime < s.endTime, "Giờ kết thúc phải sau giờ bắt đầu"))
    .max(21)
    .refine((slots) => findSlotOverlap(slots) === null, "Hai ca trong cùng một ngày bị trùng giờ"),
});

export const criterionSchema = z
  .object({
    classId: z.number().int().positive().nullable(),
    name: z.string().trim().min(1, "Tên tiêu chí không được trống").max(80),
    kind: z.enum(["score", "yesno"]),
    minScore: z.number().int().min(0).max(100).default(1),
    maxScore: z.number().int().min(1).max(100).default(5),
    sortOrder: z.number().int().default(0),
    active: z.boolean().default(true),
  })
  .refine((c) => c.kind === "yesno" || c.minScore < c.maxScore, "Điểm tối đa phải lớn hơn điểm tối thiểu");

export const lessonRefSchema = z.object({
  classId: z.number().int().positive(),
  date: dateStr,
  startTime: timeStr,
  endTime: timeStr,
});

/** Create an extra lesson, cancel one, or undo a cancellation. */
export const lessonUpsertSchema = lessonRefSchema.extend({
  status: z.enum(["scheduled", "extra", "cancelled"]),
  note: z.string().max(500).nullable().optional(),
});

export const attendanceEntrySchema = z.object({
  studentId: z.number().int().positive(),
  /** null clears the mark (and its scores). */
  status: z.enum(["present", "excused", "unexcused"]).nullable(),
  note: z.string().max(500).nullable().optional(),
  comment: z.string().max(4000).nullable().optional(),
  scores: z
    .array(z.object({ criterionId: z.number().int().positive(), value: z.number().int().min(0).max(100).nullable() }))
    .optional(),
});

export const attendanceSaveSchema = z.object({
  lesson: lessonRefSchema,
  entries: z.array(attendanceEntrySchema).min(1).max(200),
});

export const slipUpdateSchema = z.object({
  studentId: z.number().int().positive(),
  month: monthStr,
  comment: z.string().max(4000).nullable().optional(),
  note: z.string().max(2000).nullable().optional(),
  paid: z.boolean().optional(),
});

export const billingSettingsSchema = z.object({
  slipTitle: z.string().trim().max(120).nullable(),
  bankBin: z.string().regex(/^\d{6}$/, "Mã ngân hàng không hợp lệ").nullable(),
  bankAccount: z
    .string()
    .trim()
    .regex(/^[0-9A-Za-z ]{4,40}$/, "Số tài khoản chỉ gồm chữ và số")
    .nullable(),
  bankHolder: z.string().trim().max(120).nullable(),
  defaultFee: money,
  chargeUnexcused: z.boolean(),
  billingDay: z.number().int().min(1, "Ngày từ 1 đến 28").max(28, "Ngày từ 1 đến 28").default(1),
});
