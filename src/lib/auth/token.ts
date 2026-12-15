/**
 * Signed cookie values: base64url(JSON payload) + "." + base64url(HMAC-SHA256).
 * The key is SESSION_SECRET. Uses Web Crypto so it runs in the proxy too.
 */

export const SESSION_COOKIE = "xba_session";
export const CHALLENGE_COOKIE = "xba_challenge";
export const SESSION_TTL_SECONDS = 90 * 24 * 60 * 60;
export const CHALLENGE_TTL_SECONDS = 5 * 60;

/** A signed-in device: `cid` is the passkey's credential id. */
export type SessionPayload = { kind: "session"; cid: string; exp: number };

/** A WebAuthn ceremony in progress. */
export type ChallengePayload = {
  kind: "challenge";
  purpose: "register" | "login";
  challenge: string;
  deviceName?: string;
  exp: number;
};

type Payload = SessionPayload | ChallengePayload;

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function key(): Promise<CryptoKey> {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET is not set (32+ characters)");
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

export async function signToken(payload: Payload): Promise<string> {
  const body = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", await key(), encoder.encode(body)));
  return `${body}.${toBase64Url(signature)}`;
}

/** Returns the payload when the signature is valid and it has not expired. */
async function verifyToken(token: string | undefined): Promise<Payload | null> {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  try {
    const ok = await crypto.subtle.verify(
      "HMAC",
      await key(),
      fromBase64Url(signature) as Uint8Array<ArrayBuffer>,
      encoder.encode(body),
    );
    if (!ok) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(body))) as Payload;
    if (typeof payload.exp !== "number" || payload.exp < Date.now() / 1000) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function readSession(token: string | undefined): Promise<SessionPayload | null> {
  const payload = await verifyToken(token);
  return payload?.kind === "session" ? payload : null;
}

export async function readChallenge(
  token: string | undefined,
  purpose: ChallengePayload["purpose"],
): Promise<ChallengePayload | null> {
  const payload = await verifyToken(token);
  return payload?.kind === "challenge" && payload.purpose === purpose ? payload : null;
}

export function expiresIn(seconds: number): number {
  return Math.floor(Date.now() / 1000) + seconds;
}

/** Compares two strings without leaking where they differ. */
export function safeEqual(a: string, b: string): boolean {
  const x = encoder.encode(a);
  const y = encoder.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}
