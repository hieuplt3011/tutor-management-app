import { NextRequest, NextResponse } from "next/server";
import { requireUser, parseBody } from "@/lib/auth-helpers";
import { ClassGroup, ClassSchedule, Student, sequelize } from "@/lib/db/index";
import { classSchema } from "@/lib/validations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const { user, response } = await requireUser();
  if (response) return response;

  const classes = await ClassGroup.findAll({
    where: { createdBy: user.id, deletedAt: null },
    include: [
      { model: ClassSchedule, as: "schedules" },
      { model: Student, as: "students", attributes: ["id", "name"], where: { deletedAt: null }, required: false },
    ],
    order: [["name", "ASC"]],
  });
  return NextResponse.json(classes);
}

export async function POST(req: NextRequest) {
  const { user, response } = await requireUser();
  if (response) return response;

  const { value, response: badBody } = await parseBody(req, classSchema);
  if (badBody) return badBody;

  const created = await sequelize.transaction(async (transaction) => {
    const cls = await ClassGroup.create(
      { name: value.name, feePerLesson: value.feePerLesson, color: value.color ?? null, createdBy: user.id },
      { transaction }
    );
    await ClassSchedule.bulkCreate(
      value.schedules.map((s) => ({ ...s, classId: cls.id })),
      { transaction }
    );
    return cls;
  });
  return NextResponse.json(created, { status: 201 });
}
