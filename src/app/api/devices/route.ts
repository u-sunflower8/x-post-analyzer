import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { deletePasskey, setEnrollmentOpen } from "@/lib/db/passkeys";
import { currentSession, jsonError } from "@/lib/auth/server";

/** Removes a registered device. The device in use cannot remove itself. */
export async function DELETE(request: NextRequest) {
  const { id } = (await request.json()) as { id?: string };
  if (!id) return jsonError("端末が指定されていません", 400);
  const session = await currentSession(request);
  if (session?.cid === id) return jsonError("いま使っている端末は削除できません。別の端末から削除してください。", 400);
  await deletePasskey(id);
  return NextResponse.json({ ok: true });
}

/** Opens or closes registering new devices with the password. */
export async function PATCH(request: NextRequest) {
  const { enrollmentOpen } = (await request.json()) as { enrollmentOpen?: boolean };
  if (typeof enrollmentOpen !== "boolean") return jsonError("値が正しくありません", 400);
  await setEnrollmentOpen(enrollmentOpen);
  return NextResponse.json({ ok: true, enrollmentOpen });
}
