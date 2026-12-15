import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, readSession } from "@/lib/auth/token";
import { passkeyExists } from "@/lib/db/passkeys";

/** Pages and APIs anyone may reach: the sign-in page and the passkey ceremony. */
function isPublic(pathname: string) {
  return pathname === "/login" || pathname.startsWith("/api/auth/");
}

/**
 * Only devices with a registered passkey get in. A device signs in once on /login
 * and then carries a signed session cookie; removing the device in /devices
 * shuts it out on its next request.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (isPublic(pathname)) return NextResponse.next();

  let signedIn = false;
  try {
    const session = await readSession(request.cookies.get(SESSION_COOKIE)?.value);
    signedIn = session !== null && (await passkeyExists(session.cid));
  } catch (error) {
    console.error("session check failed", error);
  }
  if (signedIn) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "ログインが必要です" }, { status: 401 });
  }
  const login = new URL("/login", request.url);
  if (pathname !== "/") login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  // Icons stay public so the home screen can fetch them before sign-in.
  matcher: "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon).*)",
};
