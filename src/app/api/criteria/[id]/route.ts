import { NextRequest, NextResponse } from "next/server";
import { requireUser, parseBody, jsonError, findOwnedClass } from "@/lib/auth-helpers";
import { Criterion, LessonScore } from "@/lib/db/index";
import { criterionSchema } from "@/lib/validations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function findOwned(userId: number, id: string) {
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return null;
  return Criterion.findOne({ where: { id: n, createdBy: userId } });
}

export async function PUT(req: NextRequest, { params }: Ctx) {
  const { user, response } = await requireUser();
  if (response) return response;
  const { id } = await params;

  const criterion = await findOwned(user.id, id);
  if (!criterion) return jsonError(404, "Không tìm thấy tiêu chí");

  const { value, response: badBody } = await parseBody(req, criterionSchema);
  if (badBody) return badBody;
  if (value.classId && !(await findOwnedClass(user.id, value.classId))) {
    return jsonError(400, "Lớp không tồn tại");
  }

  await criterion.update({
    ...value,
    ...(value.kind === "yesno" ? { minScore: 0, maxScore: 1 } : {}),
  });
  return NextResponse.json(criterion);
}

/** A criterion that already has scores is only switched off, so past progress stays readable. */
export async function DELETE(_: NextRequest, { params }: Ctx) {
  const { user, response } = await requireUser();
  if (response) return response;
  const { id } = await params;

  const criterion = await findOwned(user.id, id);
  if (!criterion) return jsonError(404, "Không tìm thấy tiêu chí");

  const used = await LessonScore.count({ where: { criterionId: criterion.id } });
  if (used > 0) {
    await criterion.update({ active: false });
    return NextResponse.json({ ok: true, archived: true });
  }
  await criterion.destroy();
  return NextResponse.json({ ok: true, archived: false });
}
