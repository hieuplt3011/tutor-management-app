import { NextRequest, NextResponse } from "next/server";
import { requireUser, parseBody, jsonError, findOwnedStudent } from "@/lib/auth-helpers";
import { ClassGroup, Criterion, MonthlySlip } from "@/lib/db/index";
import { attendanceInRange, getTeacherSettings, scoresFor } from "@/lib/classroom";
import { resolveFee, summarizeCharges } from "@/lib/fees";
import { billingPeriod } from "@/lib/lessons";
import { monthSummaryLines } from "@/lib/progress";
import { bankName } from "@/lib/vietqr";
import { monthStr, slipUpdateSchema } from "@/lib/validations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The fee slip (phiếu học phí) for one student and month. */
export async function GET(req: NextRequest) {
  const { user, response } = await requireUser();
  if (response) return response;

  const month = monthStr.safeParse(req.nextUrl.searchParams.get("month"));
  if (!month.success) return jsonError(400, "Tháng không hợp lệ");
  // Deleted students keep their history, so their slips stay reachable.
  const student = await findOwnedStudent(user.id, req.nextUrl.searchParams.get("studentId") ?? "", {
    includeDeleted: true,
    include: [{ model: ClassGroup, as: "class", required: false }],
  });
  if (!student) return jsonError(404, "Không tìm thấy học sinh");

  const settings = await getTeacherSettings(user.id);
  const { from, to } = billingPeriod(month.data, settings.billingDay);
  const rows = await attendanceInRange(user.id, from, to, student.id);
  const summary = summarizeCharges(rows, settings.chargeUnexcused);
  const slip = await MonthlySlip.findOne({ where: { studentId: student.id, month: month.data } });

  const counted = rows.filter((r) => r.lessonStatus !== "cancelled");
  const scores = await scoresFor(counted.map((r) => r.attendanceId));
  const criteria = scores.length
    ? await Criterion.findAll({ where: { createdBy: user.id }, order: [["sortOrder", "ASC"], ["id", "ASC"]] })
    : [];
  const dateByAttendance = new Map(counted.map((r) => [r.attendanceId, r.date]));
  const progress = monthSummaryLines(
    criteria.map((c) => ({ id: c.id, name: c.name, kind: c.kind })),
    scores.map((s) => ({ criterionId: s.criterionId, value: s.value, date: dateByAttendance.get(s.attendanceId)! }))
  );

  const cls = (student as unknown as { class?: ClassGroup | null }).class ?? null;
  return NextResponse.json({
    month: month.data,
    from,
    to,
    student: { id: student.id, name: student.name, deleted: !!student.deletedAt },
    className: cls?.name ?? null,
    lessons: summary.lessons,
    total: summary.total,
    feePerLesson: summary.feePerLesson ?? resolveFee(student.feePerLesson, cls?.feePerLesson, settings.defaultFee),
    mixedFees: summary.lessons > 0 && summary.feePerLesson === null,
    dates: summary.dates,
    absences: counted
      .filter((r) => r.status !== "present")
      .map((r) => ({ date: r.date, status: r.status, charged: summary.dates.includes(r.date) && r.status === "unexcused" }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    comment: slip?.comment ?? null,
    note: slip?.note ?? null,
    paidAt: slip?.paidAt ?? null,
    progress,
    teacher: {
      title: settings.slipTitle || settings.name || null,
      bankBin: settings.bankBin,
      bankName: bankName(settings.bankBin),
      bankAccount: settings.bankAccount,
      bankHolder: settings.bankHolder,
    },
  });
}

/** Save the slip's comment and note, or mark it paid / unpaid. */
export async function PUT(req: NextRequest) {
  const { user, response } = await requireUser();
  if (response) return response;

  const { value, response: badBody } = await parseBody(req, slipUpdateSchema);
  if (badBody) return badBody;
  const student = await findOwnedStudent(user.id, value.studentId, { includeDeleted: true });
  if (!student) return jsonError(404, "Không tìm thấy học sinh");

  const [slip] = await MonthlySlip.findOrCreate({
    where: { studentId: student.id, month: value.month },
    defaults: { studentId: student.id, month: value.month, comment: null, note: null, paidAt: null },
  });
  await slip.update({
    ...(value.comment !== undefined ? { comment: value.comment?.trim() || null } : {}),
    ...(value.note !== undefined ? { note: value.note?.trim() || null } : {}),
    ...(value.paid !== undefined ? { paidAt: value.paid ? slip.paidAt ?? new Date() : null } : {}),
  });
  return NextResponse.json(slip);
}
