"use client";

import { useState } from "react";
import { KeyRound, Loader2, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { registerPasskey, signInWithPasskey } from "@/lib/auth/client";

export function LoginClient({
  next,
  hasPasskeys,
  enrollmentOpen,
  initialDeviceName,
}: {
  next: string;
  hasPasskeys: boolean;
  enrollmentOpen: boolean;
  initialDeviceName: string;
}) {
  const [busy, setBusy] = useState<"login" | "register" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [deviceName, setDeviceName] = useState(initialDeviceName);

  async function run(kind: "login" | "register") {
    setBusy(kind);
    setError(null);
    try {
      if (kind === "login") await signInWithPasskey();
      else await registerPasskey({ password, deviceName });
      window.location.assign(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "うまくいきませんでした");
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <p role="alert" className="rounded-lg border border-chart-2/40 bg-white px-4 py-3 text-sm text-chart-2">
          {error}
        </p>
      )}

      {hasPasskeys && (
        <Card className="border-border">
          <CardContent className="space-y-3">
            <p className="text-sm text-secondary-foreground">
              登録済みの端末なら、顔認証や指紋、PINで入れます。
            </p>
            <Button className="w-full" onClick={() => run("login")} disabled={busy !== null}>
              {busy === "login" ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
              ログインする
            </Button>
          </CardContent>
        </Card>
      )}

      <Card className="border-border">
        <CardContent className="space-y-4">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Smartphone className="h-4 w-4" />
              この端末を登録する
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              はじめて使う端末は、ここで登録します。登録すると、この端末にパスキーが保存されます。
            </p>
          </div>

          {enrollmentOpen ? (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                void run("register");
              }}
            >
              <label className="block space-y-1">
                <span className="text-xs text-muted-foreground">パスワード（これまでのログインと同じもの）</span>
                <Input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-white"
                  required
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs text-muted-foreground">端末の名前（あとで見分けるため）</span>
                <Input
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  maxLength={40}
                  className="bg-white"
                />
              </label>
              <Button type="submit" variant="outline" className="w-full" disabled={busy !== null || !password}>
                {busy === "register" && <Loader2 className="h-4 w-4 animate-spin" />}
                登録してログインする
              </Button>
            </form>
          ) : (
            <p className="text-sm text-secondary-foreground">
              新しい端末の登録は、締め切っています。登録済みの端末で「端末」のページを開き、受付を再開してから登録してください。
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
