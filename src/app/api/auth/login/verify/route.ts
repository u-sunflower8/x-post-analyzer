import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyAuthenticationResponse, type AuthenticationResponseJSON } from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import { getPasskey, markPasskeyUsed } from "@/lib/db/passkeys";
import { jsonError, relyingParty, setSessionCookie } from "@/lib/auth/server";
import { CHALLENGE_COOKIE, readChallenge } from "@/lib/auth/token";

/** Checks the passkey's signature and signs this device in. */
export async function POST(request: NextRequest) {
  const challenge = await readChallenge(request.cookies.get(CHALLENGE_COOKIE)?.value, "login");
  if (!challenge) return jsonError("時間切れです。もう一度やり直してください。", 400);

  const body = (await request.json()) as AuthenticationResponseJSON;
  const passkey = await getPasskey(body.id);
  if (!passkey) {
    return jsonError("この端末のパスキーは登録されていません。下の「この端末を登録する」から登録してください。", 401);
  }

  const { rpID, origin } = relyingParty(request);
  try {
    const result = await verifyAuthenticationResponse({
      response: body,
      expectedChallenge: challenge.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
      credential: {
        id: passkey.id,
        publicKey: isoBase64URL.toBuffer(passkey.public_key),
        counter: passkey.counter,
        transports: passkey.transports as AuthenticatorTransport[],
      },
    });
    if (!result.verified) return jsonError("ログインできませんでした", 401);

    await markPasskeyUsed(passkey.id, result.authenticationInfo.newCounter);
    const response = NextResponse.json({ ok: true });
    await setSessionCookie(response, request, passkey.id);
    return response;
  } catch (error) {
    console.error("passkey sign-in failed", error);
    return jsonError("ログインできませんでした", 401);
  }
}
