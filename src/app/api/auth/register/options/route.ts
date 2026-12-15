import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { generateRegistrationOptions } from "@simplewebauthn/server";
import { isEnrollmentOpen, listPasskeys, passkeyExists } from "@/lib/db/passkeys";
import { RP_NAME, currentSession, jsonError, relyingParty, setChallengeCookie } from "@/lib/auth/server";
import { safeEqual } from "@/lib/auth/token";

/**
 * Starts registering this device. Allowed for a device that is already signed in,
 * or with the password while enrollment is open.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { password?: string; deviceName?: string };
  const deviceName = (body.deviceName ?? "").trim().slice(0, 40) || "名前なしの端末";

  const session = await currentSession(request);
  const signedIn = session !== null && (await passkeyExists(session.cid));
  if (!signedIn) {
    if (!(await isEnrollmentOpen())) {
      return jsonError("新しい端末の登録は締め切っています。登録済みの端末で受付を再開してください。", 403);
    }
    const password = process.env.ADMIN_PASSWORD;
    if (!password || !safeEqual(body.password ?? "", password)) {
      await new Promise((resolve) => setTimeout(resolve, 800));
      return jsonError("パスワードが違います", 401);
    }
  }

  const { rpID } = relyingParty(request);
  const existing = await listPasskeys();
  const options = await generateRegistrationOptions({
    rpName: RP_NAME,
    rpID,
    userName: "owner",
    userDisplayName: RP_NAME,
    attestationType: "none",
    excludeCredentials: existing.map((p) => ({ id: p.id, transports: p.transports })),
    authenticatorSelection: { residentKey: "required", userVerification: "required" },
  });

  const response = NextResponse.json(options);
  await setChallengeCookie(response, request, { purpose: "register", challenge: options.challenge, deviceName });
  return response;
}
