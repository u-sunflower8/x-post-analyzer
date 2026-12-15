import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  CHALLENGE_COOKIE,
  CHALLENGE_TTL_SECONDS,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  expiresIn,
  readSession,
  signToken,
  type ChallengePayload,
} from "./token";

export const RP_NAME = "X Buzz Analyzer";

/** The site the passkeys belong to: the host the browser is on. */
export function relyingParty(request: NextRequest): { rpID: string; origin: string } {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? new URL(request.url).host;
  const proto =
    request.headers.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return { rpID: host.split(":")[0], origin: `${proto}://${host}` };
}

function cookieOptions(request: NextRequest, maxAge: number) {
  return {
    httpOnly: true,
    secure: relyingParty(request).origin.startsWith("https://"),
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function setChallengeCookie(
  response: NextResponse,
  request: NextRequest,
  payload: Omit<ChallengePayload, "kind" | "exp">,
) {
  const token = await signToken({ kind: "challenge", ...payload, exp: expiresIn(CHALLENGE_TTL_SECONDS) });
  response.cookies.set(CHALLENGE_COOKIE, token, cookieOptions(request, CHALLENGE_TTL_SECONDS));
}

/** Signs the device in and ends the ceremony. */
export async function setSessionCookie(response: NextResponse, request: NextRequest, credentialId: string) {
  const token = await signToken({ kind: "session", cid: credentialId, exp: expiresIn(SESSION_TTL_SECONDS) });
  response.cookies.set(SESSION_COOKIE, token, cookieOptions(request, SESSION_TTL_SECONDS));
  response.cookies.delete(CHALLENGE_COOKIE);
}

export async function currentSession(request: NextRequest) {
  return readSession(request.cookies.get(SESSION_COOKIE)?.value);
}

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}
