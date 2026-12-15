import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyRegistrationResponse, type RegistrationResponseJSON } from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import { insertPasskey } from "@/lib/db/passkeys";
import { jsonError, relyingParty, setSessionCookie } from "@/lib/auth/server";
import { CHALLENGE_COOKIE, readChallenge } from "@/lib/auth/token";

/** Saves the new passkey and signs this device in. */
export async function POST(request: NextRequest) {
  const challenge = await readChallenge(request.cookies.get(CHALLENGE_COOKIE)?.value, "register");
  if (!challenge) return jsonError("時間切れです。もう一度やり直してください。", 400);

  const body = (await request.json()) as RegistrationResponseJSON;
  const { rpID, origin } = relyingParty(request);
  try {
    const result = await verifyRegistrationResponse({
      response: body,
      expectedChallenge: challenge.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
    });
    if (!result.verified) return jsonError("登録を確認できませんでした", 400);

    const { credential } = result.registrationInfo;
    await insertPasskey({
      id: credential.id,
      publicKey: isoBase64URL.fromBuffer(credential.publicKey),
      counter: credential.counter,
      transports: credential.transports ?? [],
      deviceName: challenge.deviceName ?? "名前なしの端末",
    });

    const response = NextResponse.json({ ok: true });
    await setSessionCookie(response, request, credential.id);
    return response;
  } catch (error) {
    console.error("passkey registration failed", error);
    return jsonError("登録を確認できませんでした", 400);
  }
}
