"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Device = { id: string; name: string; createdAt: string; lastUsedAt: string | null };

function formatDate(iso: string | null) {
  if (!iso) return "まだ使っていません";
  return new Date(iso).toLocaleString("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

async function send(method: "DELETE" | "PATCH", body: unknown) {
  const res = await fetch("/api/devices", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "うまくいきませんでした");
}

export function DevicesClient({
  devices,
  currentId,
  enrollmentOpen,
}: {
  devices: Device[];
  currentId: string | null;
  enrollmentOpen: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  async function act(key: string, work: () => Promise<void>, done: string) {
    setBusy(key);
    try {
      await work();
      toast.success(done);
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "うまくいきませんでした");
    } finally {
      setBusy(null);
      setConfirming(null);
    }
  }

  async function logout() {
    setBusy("logout");
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.assign("/login");
  }

  return (
    <div className="space-y-6">
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-sm text-muted-foreground">登録済みの端末（{devices.length}台）</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border">
            {devices.map((device) => (
              <li key={device.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-foreground">
                    {device.name}
                    {device.id === currentId && (
                      <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                        この端末
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    登録：{formatDate(device.createdAt)}／最後のログイン：{formatDate(device.lastUsedAt)}
                  </p>
                </div>
                {device.id !== currentId &&
                  (confirming === device.id ? (
                    <div className="flex gap-2">
                      <Button size="sm" variant="ghost" onClick={() => setConfirming(null)} disabled={busy !== null}>
                        やめる
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={busy !== null}
                        onClick={() =>
                          act(device.id, () => send("DELETE", { id: device.id }), `「${device.name}」を削除しました`)
                        }
                      >
                        {busy === device.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        削除する
                      </Button>
                    </div>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => setConfirming(device.id)} disabled={busy !== null}>
                      <Trash2 className="h-3.5 w-3.5" />
                      削除
                    </Button>
                  ))}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">
            削除した端末は、次に画面を開いたときから入れなくなります。端末のパスキー自体は、その端末の設定から消してください。
          </p>
        </CardContent>
      </Card>

      <Card className="border-border">
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">
              新しい端末の登録：{enrollmentOpen ? "受付中" : "締め切り中"}
            </p>
            <p className="text-xs text-muted-foreground">
              {enrollmentOpen
                ? "受付中は、パスワードを知っていれば、どの端末からでも登録できてしまいます。使う端末を登録し終えたら、締め切ってください。"
                : "パスワードを知っていても、新しい端末は登録できません。機種変更のときだけ、受付を再開してください。"}
            </p>
          </div>
          <Button
            variant={enrollmentOpen ? "default" : "outline"}
            disabled={busy !== null}
            onClick={() =>
              act(
                "enrollment",
                () => send("PATCH", { enrollmentOpen: !enrollmentOpen }),
                enrollmentOpen ? "登録の受付を締め切りました" : "登録の受付を再開しました",
              )
            }
          >
            {busy === "enrollment" && <Loader2 className="h-4 w-4 animate-spin" />}
            {enrollmentOpen ? "受付を締め切る" : "受付を再開する"}
          </Button>
        </CardContent>
      </Card>

      <Button variant="ghost" onClick={logout} disabled={busy !== null}>
        {busy === "logout" ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
        この端末からログアウトする
      </Button>
    </div>
  );
}
