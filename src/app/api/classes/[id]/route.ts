import { NextRequest, NextResponse } from "next/server";
import { requireUser, parseBody, jsonError, findOwnedClass } from "@/lib/auth-helpers";
import { ClassSchedule, Student, sequelize } from "@/lib/db/index";
import { classSchema } from "@/lib/validations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: NextRequest, { params }: Ctx) {
  const { user, response } = await requireUser();
  if (response) return response;
  const { id } = await params;

  const cls = await findOwnedClass(user.id, id, {
    include: [
      { model: ClassSchedule, as: "schedules" },
      { model: Student, as: "students", attributes: ["id", "name", "feePerLesson"], where: { deletedAt: null }, required: false },
    ],
  });
  if (!cls) return jsonError(404, "Không tìm thấy lớp");
  return NextResponse.json(cls);
}

/** Replaces name, fee and the weekly slots. Stored lessons keep their own times. */
export async function PUT(req: NextRequest, { params }: Ctx) {
  const { user, response } = await requireUser();
  if (response) return response;
  const { id } = await params;

  const cls = await findOwnedClass(user.id, id);
  if (!cls) return jsonError(404, "Không tìm thấy lớp");

  const { value, response: badBody } = await parseBody(req, classSchema);
  if (badBody) return badBody;

  await sequelize.transaction(async (transaction) => {
    await cls.update(
      { name: value.name, feePerLesson: value.feePerLesson, color: value.color ?? null },
      { transaction }
    );
    await ClassSchedule.destroy({ where: { classId: cls.id }, transaction });
    await ClassSchedule.bulkCreate(
      value.schedules.map((s) => ({ ...s, classId: cls.id })),
      { transaction }
    );
  });
  return NextResponse.json(cls);
}

/**
 * Soft delete: past lessons, attendance and fees stay in reports and slips.
 * Students are released from the class so they can join another one.
 */
export async function DELETE(_: NextRequest, { params }: Ctx) {
  const { user, response } = await requireUser();
  if (response) return response;
  const { id } = await params;

  const cls = await findOwnedClass(user.id, id);
  if (!cls) return jsonError(404, "Không tìm thấy lớp");

  await sequelize.transaction(async (transaction) => {
    await cls.update({ deletedAt: new Date() }, { transaction });
    await Student.update(
      { classId: null },
      { where: { classId: cls.id, createdBy: user.id }, transaction }
    );
  });
  return NextResponse.json({ ok: true });
}
