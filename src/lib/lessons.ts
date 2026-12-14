import { addDaysStr, vnWeekday } from "./time";

/**
 * Lessons come from two places: each class's weekly slots (virtual, computed on
 * the fly) and stored rows. A row is only stored once something happens to the
 * lesson: attendance is taken, it is cancelled, or it is an extra lesson. A
 * stored row wins over the slot with the same class, date and start time, so
 * editing a class's slots moves its future lessons without leaving stale rows.
 */

export type LessonStatus = "scheduled" | "extra" | "cancelled";

export interface SlotLike {
  classId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface StoredLesson {
  id: number;
  classId: number;
  date: string;
  startTime: string;
  endTime: string;
  status: LessonStatus;
  note: string | null;
}

export interface LessonView {
  /** null until the lesson has been stored. */
  id: number | null;
  classId: number;
  date: string;
  startTime: string;
  endTime: string;
  status: LessonStatus;
  note: string | null;
  /** True when a weekly slot produces this lesson (so cancelling can be undone). */
  fromSlot: boolean;
}

export function lessonKey(classId: number, date: string, startTime: string): string {
  return `${classId}|${date}|${startTime}`;
}

/** Every YYYY-MM-DD from `from` to `to`, inclusive. */
export function eachDate(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDaysStr(d, 1)) out.push(d);
  return out;
}

/** First and last day of a YYYY-MM month. */
export function monthRange(month: string): { from: string; to: string } {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, "0")}` };
}

/** Clamp a fee-period start day to 1–28 so every month has that day. */
export function clampBillingDay(day: number | null | undefined): number {
  const d = Math.trunc(Number(day) || 1);
  return Math.min(28, Math.max(1, d));
}

/**
 * The fee period named by `month` (YYYY-MM). It starts on `startDay` of that
 * month and ends the day before `startDay` of the next month, so with
 * startDay 15, "2026-12" runs 2026-12-15 → 2027-01-14. startDay 1 is the
 * calendar month.
 */
export function billingPeriod(month: string, startDay: number): { from: string; to: string } {
  const day = clampBillingDay(startDay);
  if (day === 1) return monthRange(month);
  const [y, m] = month.split("-").map(Number);
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  const dd = (n: number) => String(n).padStart(2, "0");
  return { from: `${month}-${dd(day)}`, to: `${next}-${dd(day - 1)}` };
}

/** The YYYY-MM of the fee period that contains `date`. */
export function periodOf(date: string, startDay: number): string {
  const day = clampBillingDay(startDay);
  const [y, m, d] = date.split("-").map(Number);
  if (d >= day) return date.slice(0, 7);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

export function expandLessons(
  slots: SlotLike[],
  stored: StoredLesson[],
  from: string,
  to: string
): LessonView[] {
  const slotKeys = new Set<string>();
  const virtual: LessonView[] = [];

  for (const date of eachDate(from, to)) {
    const dow = vnWeekday(date);
    for (const s of slots) {
      if (s.dayOfWeek !== dow) continue;
      const key = lessonKey(s.classId, date, s.startTime);
      if (slotKeys.has(key)) continue;
      slotKeys.add(key);
      virtual.push({
        id: null,
        classId: s.classId,
        date,
        startTime: s.startTime,
        endTime: s.endTime,
        status: "scheduled",
        note: null,
        fromSlot: true,
      });
    }
  }

  const storedKeys = new Set<string>();
  const result: LessonView[] = [];
  for (const l of stored) {
    if (l.date < from || l.date > to) continue;
    const key = lessonKey(l.classId, l.date, l.startTime);
    storedKeys.add(key);
    result.push({ ...l, fromSlot: slotKeys.has(key) });
  }
  for (const v of virtual) {
    if (!storedKeys.has(lessonKey(v.classId, v.date, v.startTime))) result.push(v);
  }

  return result.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.startTime.localeCompare(b.startTime) ||
      a.classId - b.classId
  );
}
