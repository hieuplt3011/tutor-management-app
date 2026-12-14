import { NextRequest, NextResponse } from "next/server";
import { Op } from "sequelize";
import { requireUser, parseBody, jsonError, findOwnedClass } from "@/lib/auth-helpers";
import { Attendance, Lesson } from "@/lib/db/index";
import { lessonsInRange } from "@/lib/classroom";
import { dateStr, lessonUpsertSchema } from "@/lib/validations";
import { eachDate } from "@/lib/lessons";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Lessons between `from` and `to` (at most 62 days), with attendance counts. */
export async function GET(req: NextRequest) {
  const { user, response } = await requireUser();
  if (response) return response;

  const from = dateStr.safeParse(req.nextUrl.searchParams.get("from"));
  const to = dateStr.safeParse(req.nextUrl.searchParams.get("to"));
  if (!from.success || !to.success || from.data > to.data) return jsonError(400, "Khoảng ngày không hợp lệ");
  if (eachDate(from.data, to.data).length > 62) return jsonError(400, "Khoảng ngày tối đa 62 ngày");

  const { classes, lessons } = await lessonsInRange(user.id, from.data, to.data);
  const ids = lessons.map((l) => l.id).filter((id): id is number => id !== null);
  const marks = ids.length
    ? await Attendance.findAll({ where: { lessonId: { [Op.in]: ids } }, attributes: ["lessonId", "status"] })
    : [];
  const counts = new Map<number, { present: number; absent: number }>();
  for (const m of marks) {
    const c = counts.get(m.lessonId) ?? { present: 0, absent: 0 };
    if (m.status === "present") c.present++;
    else c.absent++;
    counts.set(m.lessonId, c);
  }

  return NextResponse.json(
    lessons
      .filter((l) => classes.has(l.classId))
      .map((l) => ({
        ...l,
        class: classes.get(l.classId),
        marked: l.id ? counts.get(l.id) ?? { present: 0, absent: 0 } : { present: 0, absent: 0 },
      }))
  );
}

/** Add an extra lesson, cancel a lesson, or undo a cancellation. */
export async function POST(req: NextRequest) {
  const { user, response } = await requireUser();
  if (response) return response;

  const { value, response: badBody } = await parseBody(req, lessonUpsertSchema);
  if (badBody) return badBody;
  if (value.startTime >= value.endTime) return jsonError(400, "Giờ kết thúc phải sau giờ bắt đầu");

  const cls = await findOwnedClass(user.id, value.classId);
  if (!cls) return jsonError(404, "Không tìm thấy lớp");

  const existing = await Lesson.findOne({
    where: { classId: cls.id, date: value.date, startTime: value.startTime },
  });
  if (existing) {
    if (value.status === "extra") return jsonError(400, "Lớp đã có buổi học vào giờ này");
    await existing.update({ status: value.status, note: value.note ?? existing.note });
    return NextResponse.json(existing);
  }

  const lesson = await Lesson.create({
    classId: cls.id,
    date: value.date,
    startTime: value.startTime,
    endTime: value.endTime,
    status: value.status,
    note: value.note ?? null,
  });
  return NextResponse.json(lesson, { status: 201 });
}
