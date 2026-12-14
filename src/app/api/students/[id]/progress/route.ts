import { NextRequest, NextResponse } from "next/server";
import { Op } from "sequelize";
import { requireUser, jsonError, findOwnedStudent } from "@/lib/auth-helpers";
import { ClassGroup, Criterion } from "@/lib/db/index";
import { attendanceInRange, scoresFor } from "@/lib/classroom";
import { monthlyByCriterion } from "@/lib/progress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Every lesson's marks, scores and comments for one student, with monthly averages. */
export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireUser();
  if (response) return response;
  const { id } = await params;

  const student = await findOwnedStudent(user.id, id, { includeDeleted: true });
  if (!student) return jsonError(404, "Không tìm thấy học sinh");

  const rows = (await attendanceInRange(user.id, "1900-01-01", "2999-12-31", student.id))
    .filter((r) => r.lessonStatus !== "cancelled")
    .sort((a, b) => a.date.localeCompare(b.date));
  const scores = await scoresFor(rows.map((r) => r.attendanceId));
  const classIds = [...new Set([...rows.map((r) => r.classId), ...(student.classId ? [student.classId] : [])])];
  const usedCriteria = [...new Set(scores.map((s) => s.criterionId))];
  const criteria = await Criterion.findAll({
    where: {
      createdBy: user.id,
      [Op.or]: [
        { id: { [Op.in]: usedCriteria.length ? usedCriteria : [0] } },
        { active: true, classId: { [Op.in]: classIds.length ? classIds : [0] } },
        { active: true, classId: null },
      ],
    },
    order: [["sortOrder", "ASC"], ["id", "ASC"]],
  });
  const classes = classIds.length
    ? await ClassGroup.findAll({ where: { id: { [Op.in]: classIds }, createdBy: user.id }, attributes: ["id", "name"] })
    : [];

  const dateOf = new Map(rows.map((r) => [r.attendanceId, r.date]));
  const monthly = monthlyByCriterion(
    scores.map((s) => ({ criterionId: s.criterionId, value: s.value, date: dateOf.get(s.attendanceId)! }))
  );

  return NextResponse.json({
    student: { id: student.id, name: student.name, deleted: !!student.deletedAt },
    criteria: criteria.map((c) => ({
      id: c.id, name: c.name, kind: c.kind, minScore: c.minScore, maxScore: c.maxScore,
      monthly: monthly.get(c.id) ?? [],
    })),
    lessons: rows.map((r) => ({
      date: r.date,
      className: classes.find((c) => c.id === r.classId)?.name ?? null,
      status: r.status,
      note: r.note,
      comment: r.comment,
      scores: scores
        .filter((s) => s.attendanceId === r.attendanceId)
        .map((s) => ({ criterionId: s.criterionId, value: s.value })),
    })),
  });
}
