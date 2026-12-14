import { NextRequest, NextResponse } from "next/server";
import { requireUser, jsonError } from "@/lib/auth-helpers";
import { ClassGroup } from "@/lib/db/index";
import {
  attendanceInRange, getTeacherSettings, ownedStudents, slipsForMonth, summarizeByStudent,
} from "@/lib/classroom";
import { isCharged, resolveFee } from "@/lib/fees";
import { billingPeriod, periodOf } from "@/lib/lessons";
import { todayVN } from "@/lib/time";
import { monthStr } from "@/lib/validations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Dashboard tiles and the student table for one month.
 * Months are fee periods (see billingPeriod): this month = sum of the period's fees;
 * this year = January's period to the selected one;
 * today = fees from today's marks; unpaid = this month's fees not marked paid.
 */
export async function GET(req: NextRequest) {
  const { user, response } = await requireUser();
  if (response) return response;

  const today = todayVN();
  const settings = await getTeacherSettings(user.id);
  const parsed = monthStr.safeParse(req.nextUrl.searchParams.get("month") ?? periodOf(today, settings.billingDay));
  if (!parsed.success) return jsonError(400, "Tháng không hợp lệ");
  const month = parsed.data;
  const { from, to } = billingPeriod(month, settings.billingDay);
  const yearFrom = billingPeriod(`${month.slice(0, 4)}-01`, settings.billingDay).from;
  const [students, classes, yearRows, todayRows] = await Promise.all([
    ownedStudents(user.id, true),
    ClassGroup.findAll({ where: { createdBy: user.id }, attributes: ["id", "name", "color", "feePerLesson", "deletedAt"] }),
    attendanceInRange(user.id, yearFrom, to),
    attendanceInRange(user.id, today, today),
  ]);
  const monthRows = yearRows.filter((r) => r.date >= from);
  const yearTotal = [...summarizeByStudent(yearRows, settings.chargeUnexcused).values()].reduce((s, m) => s + m.total, 0);
  const monthByStudent = summarizeByStudent(monthRows, settings.chargeUnexcused);
  const slips = await slipsForMonth([...monthByStudent.keys()], month);
  const classById = new Map(classes.map((c) => [c.id, c]));

  const rows = students
    .filter((s) => !s.deletedAt || (monthByStudent.get(s.id)?.lessons ?? 0) > 0)
    .map((s) => {
      const summary = monthByStudent.get(s.id);
      const cls = s.classId ? classById.get(s.classId) : undefined;
      const todayMark = todayRows.filter((r) => r.studentId === s.id && r.lessonStatus !== "cancelled").at(-1);
      const slip = slips.get(s.id);
      return {
        id: s.id,
        name: s.name,
        deleted: !!s.deletedAt,
        classId: s.classId,
        className: cls?.name ?? null,
        classColor: cls?.color ?? null,
        todayStatus: todayMark?.status ?? null,
        lessons: summary?.lessons ?? 0,
        feePerLesson:
          summary?.feePerLesson ?? resolveFee(s.feePerLesson, cls?.feePerLesson, settings.defaultFee),
        total: summary?.total ?? 0,
        paid: !!slip?.paidAt,
      };
    });

  const monthTotal = rows.reduce((s, r) => s + r.total, 0);
  const unpaidRows = rows.filter((r) => r.total > 0 && !r.paid);

  return NextResponse.json({
    month,
    from,
    to,
    billingDay: settings.billingDay,
    today,
    tiles: {
      students: students.filter((s) => !s.deletedAt).length,
      year: yearTotal,
      month: monthTotal,
      today: todayRows
        .filter((r) => r.lessonStatus !== "cancelled" && isCharged(r.status, settings.chargeUnexcused))
        .reduce((s, r) => s + r.fee, 0),
      unpaid: unpaidRows.reduce((s, r) => s + r.total, 0),
      unpaidCount: unpaidRows.length,
    },
    classes: classes
      .filter((c) => !c.deletedAt)
      .map((c) => ({ id: c.id, name: c.name, color: c.color }))
      .sort((a, b) => a.name.localeCompare(b.name, "vi")),
    rows,
  });
}
