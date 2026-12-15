import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { generateAuthenticationOptions } from "@simplewebauthn/server";
import { relyingParty, setChallengeCookie } from "@/lib/auth/server";

/** Starts signing in. The browser offers whichever passkey this device has for the site. */
export async function POST(request: NextRequest) {
  const { rpID } = relyingParty(request);
  const options = await generateAuthenticationOptions({ rpID, userVerification: "required" });
  const response = NextResponse.json(options);
  await setChallengeCookie(response, request, { purpose: "login", challenge: options.challenge });
  return response;
}
