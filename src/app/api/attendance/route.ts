import { NextRequest, NextResponse } from "next/server";
import { Op } from "sequelize";
import { requireUser, parseBody, jsonError, findOwnedClass } from "@/lib/auth-helpers";
import { Attendance, Lesson, LessonScore, Student, sequelize } from "@/lib/db/index";
import { criteriaForClass, ensureLesson, getTeacherSettings, lessonsInRange } from "@/lib/classroom";
import { resolveFee } from "@/lib/fees";
import { attendanceSaveSchema, dateStr } from "@/lib/validations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Everything the attendance screen needs for one day: each lesson with its
 * class roster, the marks and scores already saved, and the class criteria.
 */
export async function GET(req: NextRequest) {
  const { user, response } = await requireUser();
  if (response) return response;

  const date = dateStr.safeParse(req.nextUrl.searchParams.get("date"));
  if (!date.success) return jsonError(400, "Ngày không hợp lệ");

  const { classes, lessons } = await lessonsInRange(user.id, date.data, date.data);
  const lessonIds = lessons.map((l) => l.id).filter((id): id is number => id !== null);
  const marks = lessonIds.length
    ? await Attendance.findAll({
        where: { lessonId: { [Op.in]: lessonIds } },
        include: [{ model: LessonScore, as: "scores" }],
      })
    : [];

  const classIds = [...new Set(lessons.map((l) => l.classId))];
  const roster = classIds.length
    ? await Student.findAll({
        where: { createdBy: user.id, deletedAt: null, classId: { [Op.in]: classIds } },
        attributes: ["id", "name", "classId", "feePerLesson"],
        order: [["name", "ASC"]],
      })
    : [];
  // Students who were marked and later left the class (or were deleted) stay on that lesson.
  const extraIds = marks.map((m) => m.studentId).filter((id) => !roster.some((s) => s.id === id));
  const extras = extraIds.length
    ? await Student.findAll({
        where: { createdBy: user.id, id: { [Op.in]: extraIds } },
        attributes: ["id", "name", "classId", "feePerLesson", "deletedAt"],
      })
    : [];

  const criteriaByClass = new Map<number, Awaited<ReturnType<typeof criteriaForClass>>>();
  for (const id of classIds) criteriaByClass.set(id, await criteriaForClass(user.id, id));

  const result = lessons
    .filter((l) => classes.has(l.classId))
    .map((l) => {
      const lessonMarks = l.id ? marks.filter((m) => m.lessonId === l.id) : [];
      const students = [
        ...roster.filter((s) => s.classId === l.classId),
        ...extras.filter((s) => lessonMarks.some((m) => m.studentId === s.id)),
      ].map((s) => {
        const m = lessonMarks.find((x) => x.studentId === s.id);
        return {
          id: s.id,
          name: s.name,
          deleted: !!s.deletedAt,
          attendance: m
            ? {
                status: m.status,
                fee: Number(m.fee),
                note: m.note,
                comment: m.comment,
                scores: (m.scores ?? []).map((sc) => ({ criterionId: sc.criterionId, value: sc.value })),
              }
            : null,
        };
      });
      return {
        ...l,
        class: classes.get(l.classId),
        criteria: (criteriaByClass.get(l.classId) ?? []).map((c) => ({
          id: c.id, name: c.name, kind: c.kind, minScore: c.minScore, maxScore: c.maxScore,
        })),
        students,
      };
    });

  return NextResponse.json(result);
}

/** Save marks, comments and scores for one or more students of one lesson. */
export async function PUT(req: NextRequest) {
  const { user, response } = await requireUser();
  if (response) return response;

  const { value, response: badBody } = await parseBody(req, attendanceSaveSchema);
  if (badBody) return badBody;

  const cls = await findOwnedClass(user.id, value.lesson.classId, { includeDeleted: true });
  if (!cls) return jsonError(404, "Không tìm thấy lớp");

  const studentIds = value.entries.map((e) => e.studentId);
  const students = await Student.findAll({
    where: { id: { [Op.in]: studentIds }, createdBy: user.id },
  });
  if (students.length !== new Set(studentIds).size) return jsonError(400, "Học sinh không hợp lệ");

  const criteria = await criteriaForClass(user.id, cls.id);
  const settings = await getTeacherSettings(user.id);

  for (const e of value.entries) {
    for (const sc of e.scores ?? []) {
      const c = criteria.find((x) => x.id === sc.criterionId);
      if (!c) return jsonError(400, "Tiêu chí không hợp lệ");
      if (sc.value !== null && (sc.value < c.minScore || sc.value > c.maxScore)) {
        return jsonError(400, `${c.name}: điểm phải từ ${c.minScore} đến ${c.maxScore}`);
      }
    }
  }

  const lessonId = await sequelize.transaction(async (transaction) => {
    const existing = await Lesson.findOne({
      where: { classId: cls.id, date: value.lesson.date, startTime: value.lesson.startTime },
      transaction,
    });
    if (existing?.status === "cancelled") throw new CancelledLesson();
    if (!existing && cls.deletedAt) throw new CancelledLesson();
    const lesson = existing ?? (await ensureLesson(cls, value.lesson, transaction));

    for (const e of value.entries) {
      const mark = await Attendance.findOne({
        where: { lessonId: lesson.id, studentId: e.studentId },
        transaction,
      });
      if (e.status === null) {
        await mark?.destroy({ transaction });
        continue;
      }
      const student = students.find((s) => s.id === e.studentId)!;
      const row =
        mark ??
        Attendance.build({
          lessonId: lesson.id,
          studentId: e.studentId,
          status: e.status,
          fee: resolveFee(student.feePerLesson, cls.feePerLesson, settings.defaultFee),
          note: null,
          comment: null,
        });
      row.status = e.status;
      if (e.note !== undefined) row.note = e.note?.trim() || null;
      if (e.comment !== undefined) row.comment = e.comment?.trim() || null;
      await row.save({ transaction });

      for (const sc of e.scores ?? []) {
        if (sc.value === null) {
          await LessonScore.destroy({ where: { attendanceId: row.id, criterionId: sc.criterionId }, transaction });
          continue;
        }
        const existingScore = await LessonScore.findOne({
          where: { attendanceId: row.id, criterionId: sc.criterionId },
          transaction,
        });
        if (existingScore) await existingScore.update({ value: sc.value }, { transaction });
        else await LessonScore.create({ attendanceId: row.id, criterionId: sc.criterionId, value: sc.value }, { transaction });
      }
    }
    return lesson.id;
  }).catch((err) => {
    if (err instanceof CancelledLesson) return null;
    throw err;
  });

  if (lessonId === null) return jsonError(400, "Buổi học đã huỷ, không thể điểm danh");
  return NextResponse.json({ ok: true, lessonId });
}

class CancelledLesson extends Error {}
