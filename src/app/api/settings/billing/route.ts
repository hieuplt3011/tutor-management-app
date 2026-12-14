import { NextRequest, NextResponse } from "next/server";
import { requireUser, parseBody } from "@/lib/auth-helpers";
import { User } from "@/lib/db/index";
import { getTeacherSettings } from "@/lib/classroom";
import { billingSettingsSchema } from "@/lib/validations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const { user, response } = await requireUser();
  if (response) return response;
  return NextResponse.json(await getTeacherSettings(user.id));
}

export async function PUT(req: NextRequest) {
  const { user, response } = await requireUser();
  if (response) return response;

  const { value, response: badBody } = await parseBody(req, billingSettingsSchema);
  if (badBody) return badBody;

  await User.update(
    {
      slipTitle: value.slipTitle || null,
      bankBin: value.bankBin,
      bankAccount: value.bankAccount ? value.bankAccount.replace(/\s+/g, "") : null,
      bankHolder: value.bankHolder ? value.bankHolder.toUpperCase() : null,
      defaultFee: value.defaultFee,
      chargeUnexcused: value.chargeUnexcused,
      billingDay: value.billingDay,
    },
    { where: { id: user.id } }
  );
  return NextResponse.json(await getTeacherSettings(user.id));
}
