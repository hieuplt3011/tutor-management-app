/**
 * Server-side queries shared by the class, attendance, dashboard, slip and
 * progress routes. Every function takes the signed-in user's id and scopes by
 * `createdBy`, like the helpers in auth-helpers.ts.
 */
import { Op, type Transaction } from "sequelize";
import {
  Attendance, ClassGroup, ClassSchedule, Criterion, Lesson, LessonScore, MonthlySlip, Student, User,
} from "@/lib/db/index";
import { clampBillingDay, expandLessons, type LessonView } from "@/lib/lessons";
import { summarizeCharges, type AttendanceStatus, type MonthSummary } from "@/lib/fees";
import { vnWeekday } from "@/lib/time";

export interface TeacherSettings {
  name: string | null;
  slipTitle: string | null;
  bankBin: string | null;
  bankAccount: string | null;
  bankHolder: string | null;
  defaultFee: number;
  chargeUnexcused: boolean;
  /** Day of the month each fee period starts, 1–28. */
  billingDay: number;
}

export async function getTeacherSettings(userId: number): Promise<TeacherSettings> {
  const u = await User.findByPk(userId);
  return {
    name: u?.name ?? null,
    slipTitle: u?.slipTitle ?? null,
    bankBin: u?.bankBin ?? null,
    bankAccount: u?.bankAccount ?? null,
    bankHolder: u?.bankHolder ?? null,
    defaultFee: Number(u?.defaultFee ?? 0),
    chargeUnexcused: u?.chargeUnexcused ?? false,
    billingDay: clampBillingDay(u?.billingDay),
  };
}

export interface ClassInfo {
  id: number;
  name: string;
  color: string | null;
  feePerLesson: number;
  deleted: boolean;
}

function toClassInfo(c: ClassGroup): ClassInfo {
  return {
    id: c.id,
    name: c.name,
    color: c.color,
    feePerLesson: Number(c.feePerLesson),
    deleted: !!c.deletedAt,
  };
}

/**
 * Lessons between two dates: weekly slots of active classes merged with stored
 * lessons (stored ones of deleted classes are kept, so history stays visible).
 */
export async function lessonsInRange(
  userId: number,
  from: string,
  to: string,
  classId?: number
): Promise<{ classes: Map<number, ClassInfo>; lessons: LessonView[] }> {
  const classes = await ClassGroup.findAll({
    where: { createdBy: userId, ...(classId ? { id: classId } : {}) },
    include: [{ model: ClassSchedule, as: "schedules" }],
  });
  const classMap = new Map(classes.map((c) => [c.id, toClassInfo(c)]));
  const slots = classes
    .filter((c) => !c.deletedAt)
    .flatMap((c) => (c.schedules ?? []).map((s) => ({
      classId: c.id, dayOfWeek: s.dayOfWeek, startTime: s.startTime, endTime: s.endTime,
    })));
  const stored = classMap.size
    ? await Lesson.findAll({
        where: { classId: { [Op.in]: [...classMap.keys()] }, date: { [Op.between]: [from, to] } },
      })
    : [];
  const lessons = expandLessons(
    slots,
    stored.map((l) => ({
      id: l.id, classId: l.classId, date: l.date, startTime: l.startTime,
      endTime: l.endTime, status: l.status, note: l.note,
    })),
    from,
    to
  );
  return { classes: classMap, lessons };
}

/** Find the stored lesson, or store it now (attendance or a cancellation needs a row). */
export async function ensureLesson(
  cls: ClassGroup,
  ref: { date: string; startTime: string; endTime: string },
  transaction?: Transaction
): Promise<Lesson> {
  const existing = await Lesson.findOne({
    where: { classId: cls.id, date: ref.date, startTime: ref.startTime },
    transaction,
  });
  if (existing) return existing;
  const slot = await ClassSchedule.findOne({
    where: { classId: cls.id, dayOfWeek: vnWeekday(ref.date), startTime: ref.startTime },
    transaction,
  });
  return Lesson.create(
    {
      classId: cls.id,
      date: ref.date,
      startTime: ref.startTime,
      endTime: ref.endTime,
      status: slot ? "scheduled" : "extra",
      note: null,
    },
    { transaction }
  );
}

export async function criteriaForClass(userId: number, classId: number) {
  return Criterion.findAll({
    where: {
      createdBy: userId,
      active: true,
      [Op.or]: [{ classId }, { classId: null }],
    },
    order: [["sortOrder", "ASC"], ["id", "ASC"]],
  });
}

export interface ChargeRecord {
  attendanceId: number;
  studentId: number;
  classId: number;
  date: string;
  status: AttendanceStatus;
  fee: number;
  lessonStatus: "scheduled" | "extra" | "cancelled";
  comment: string | null;
  note: string | null;
}

/** Every attendance mark between two dates, for the user's own classes. */
export async function attendanceInRange(
  userId: number,
  from: string,
  to: string,
  studentId?: number
): Promise<ChargeRecord[]> {
  const rows = await Attendance.findAll({
    where: studentId ? { studentId } : {},
    include: [
      {
        model: Lesson,
        as: "lesson",
        required: true,
        where: { date: { [Op.between]: [from, to] } },
        include: [{ model: ClassGroup, as: "class", required: true, attributes: ["id"], where: { createdBy: userId } }],
      },
    ],
  });
  return rows.map((a) => ({
    attendanceId: a.id,
    studentId: a.studentId,
    classId: a.lesson!.classId,
    date: a.lesson!.date,
    status: a.status,
    fee: Number(a.fee),
    lessonStatus: a.lesson!.status,
    comment: a.comment,
    note: a.note,
  }));
}

export function summarizeByStudent(
  rows: ChargeRecord[],
  chargeUnexcused: boolean
): Map<number, MonthSummary> {
  const by = new Map<number, ChargeRecord[]>();
  for (const r of rows) by.set(r.studentId, [...(by.get(r.studentId) ?? []), r]);
  const out = new Map<number, MonthSummary>();
  for (const [id, list] of by) out.set(id, summarizeCharges(list, chargeUnexcused));
  return out;
}

export async function slipsForMonth(studentIds: number[], month: string) {
  if (studentIds.length === 0) return new Map<number, MonthlySlip>();
  const slips = await MonthlySlip.findAll({ where: { studentId: { [Op.in]: studentIds }, month } });
  return new Map(slips.map((s) => [s.studentId, s]));
}

export async function scoresFor(attendanceIds: number[]) {
  if (attendanceIds.length === 0) return [];
  return LessonScore.findAll({ where: { attendanceId: { [Op.in]: attendanceIds } } });
}

export async function ownedStudents(userId: number, includeDeleted = false) {
  return Student.findAll({
    where: { createdBy: userId, ...(includeDeleted ? {} : { deletedAt: null }) },
    order: [["name", "ASC"]],
  });
}
