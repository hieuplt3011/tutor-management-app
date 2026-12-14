import { NextRequest, NextResponse } from "next/server";
import { requireUser, jsonError } from "@/lib/auth-helpers";
import { Attendance, ClassGroup, Lesson } from "@/lib/db/index";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Remove an extra lesson that was added by mistake. Lessons with attendance are kept. */
export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireUser();
  if (response) return response;
  const { id } = await params;
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return jsonError(404, "Không tìm thấy buổi học");

  const lesson = await Lesson.findOne({
    where: { id: n },
    include: [{ model: ClassGroup, as: "class", required: true, where: { createdBy: user.id } }],
  });
  if (!lesson) return jsonError(404, "Không tìm thấy buổi học");
  if (lesson.status !== "extra") return jsonError(400, "Chỉ xoá được buổi học thêm; buổi cố định hãy chọn Huỷ buổi");
  if ((await Attendance.count({ where: { lessonId: lesson.id } })) > 0) {
    return jsonError(400, "Buổi học đã điểm danh, không thể xoá");
  }
  await lesson.destroy();
  return NextResponse.json({ ok: true });
}
