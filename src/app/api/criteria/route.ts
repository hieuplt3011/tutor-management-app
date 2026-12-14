import { NextRequest, NextResponse } from "next/server";
import { requireUser, parseBody, jsonError, findOwnedClass } from "@/lib/auth-helpers";
import { Criterion } from "@/lib/db/index";
import { criterionSchema } from "@/lib/validations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const { user, response } = await requireUser();
  if (response) return response;

  const criteria = await Criterion.findAll({
    where: { createdBy: user.id },
    order: [["sortOrder", "ASC"], ["id", "ASC"]],
  });
  return NextResponse.json(criteria);
}

export async function POST(req: NextRequest) {
  const { user, response } = await requireUser();
  if (response) return response;

  const { value, response: badBody } = await parseBody(req, criterionSchema);
  if (badBody) return badBody;
  if (value.classId && !(await findOwnedClass(user.id, value.classId))) {
    return jsonError(400, "Lớp không tồn tại");
  }

  const criterion = await Criterion.create({
    ...value,
    ...(value.kind === "yesno" ? { minScore: 0, maxScore: 1 } : {}),
    createdBy: user.id,
  });
  return NextResponse.json(criterion, { status: 201 });
}
