"use client";

import { WebAuthnError, startAuthentication, startRegistration } from "@simplewebauthn/browser";

async function post(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "うまくいきませんでした");
  return data;
}

/** Turns the browser's errors into words the owner can act on. */
function explain(error: unknown): Error {
  if (error instanceof WebAuthnError) {
    if (error.code === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED") {
      return new Error("この端末は、もう登録されています。上の「ログインする」を使ってください。");
    }
  }
  if (error instanceof Error && error.name === "NotAllowedError") {
    return new Error("キャンセルされたか、時間切れになりました。もう一度お試しください。");
  }
  return error instanceof Error ? error : new Error("うまくいきませんでした");
}

export async function signInWithPasskey() {
  try {
    const optionsJSON = await post("/api/auth/login/options", {});
    const response = await startAuthentication({ optionsJSON });
    await post("/api/auth/login/verify", response);
  } catch (error) {
    throw explain(error);
  }
}

export async function registerPasskey(input: { password?: string; deviceName: string }) {
  try {
    const optionsJSON = await post("/api/auth/register/options", input);
    const response = await startRegistration({ optionsJSON });
    await post("/api/auth/register/verify", response);
  } catch (error) {
    throw explain(error);
  }
}
