import { cookies } from "next/headers";
import { isEnrollmentOpen, listPasskeys } from "@/lib/db/passkeys";
import { SESSION_COOKIE, readSession } from "@/lib/auth/token";
import { DevicesClient } from "@/components/auth/DevicesClient";

export const dynamic = "force-dynamic";

export default async function DevicesPage() {
  const session = await readSession((await cookies()).get(SESSION_COOKIE)?.value);
  const [passkeys, enrollmentOpen] = await Promise.all([listPasskeys(), isEnrollmentOpen()]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8">
        <h1 className="text-[1.6rem] font-extrabold tracking-tight text-foreground">端末</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          このアプリを開ける端末の一覧です。ここにない端末からは開けません。
        </p>
      </div>
      <DevicesClient
        currentId={session?.cid ?? null}
        enrollmentOpen={enrollmentOpen}
        devices={passkeys.map((p) => ({
          id: p.id,
          name: p.device_name,
          createdAt: new Date(p.created_at).toISOString(),
          lastUsedAt: p.last_used_at ? new Date(p.last_used_at).toISOString() : null,
        }))}
      />
    </div>
  );
}
