import { headers } from "next/headers";
import { isEnrollmentOpen, listPasskeys } from "@/lib/db/passkeys";
import { LoginClient } from "@/components/auth/LoginClient";

export const dynamic = "force-dynamic";

/** Only same-site paths, so the redirect after sign-in cannot leave the app. */
function safeNext(value: string | string[] | undefined): string {
  const next = Array.isArray(value) ? value[0] : value;
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/draft-check";
}

/** A starting name for the device, which the owner can change. */
function guessDeviceName(ua: string): string {
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return "Androidスマホ";
  if (/Windows/.test(ua)) return "Windows PC";
  if (/Macintosh/.test(ua)) return "Mac";
  return "PC";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const deviceName = guessDeviceName((await headers()).get("user-agent") ?? "");
  const [passkeys, enrollmentOpen] = await Promise.all([listPasskeys(), isEnrollmentOpen()]);

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <div className="mb-8">
        <h1 className="text-[1.6rem] font-extrabold tracking-tight text-foreground">ログイン</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          このアプリは、登録した端末からだけ開けます。
        </p>
      </div>
      <LoginClient
        next={safeNext(params.next)}
        hasPasskeys={passkeys.length > 0}
        enrollmentOpen={enrollmentOpen}
        initialDeviceName={deviceName}
      />
    </div>
  );
}
