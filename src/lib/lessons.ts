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
