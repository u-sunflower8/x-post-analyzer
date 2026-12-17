import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { deletePasskey, renamePasskey, setEnrollmentOpen } from "@/lib/db/passkeys";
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

/** Renames a device ({ id, name }), or opens or closes registering new devices ({ enrollmentOpen }). */
export async function PATCH(request: NextRequest) {
  const { enrollmentOpen, id, name } = (await request.json()) as {
    enrollmentOpen?: boolean;
    id?: string;
    name?: string;
  };
  if (id !== undefined) {
    const trimmed = (name ?? "").trim().slice(0, 40);
    if (!trimmed) return jsonError("名前を入れてください", 400);
    await renamePasskey(id, trimmed);
    return NextResponse.json({ ok: true, name: trimmed });
  }
  if (typeof enrollmentOpen !== "boolean") return jsonError("値が正しくありません", 400);
  await setEnrollmentOpen(enrollmentOpen);
  return NextResponse.json({ ok: true, enrollmentOpen });
}
