import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Signed session cookie: base64url(payload).hmac.
 * Payload: { uid, role, name, exp }.
 * The signing secret comes from SESSION_SECRET env (apps' .env).
 * If SESSION_SECRET is absent we fall back to a per-process key and warn —
 * sessions then do not survive restarts, which is dev-only acceptable.
 */

export interface Session {
  uid: string;
  role: "OWNER" | "MEMBER" | "VIEWER";
  name: string;
  exp: number; // epoch seconds
}

const TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (s !== undefined && s.length > 0) return s;
  secretKey ??= randomBytes(32).toString("hex");
  return secretKey;
}
let secretKey: string | undefined;

function b64url(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

function sign(data: string): string {
  return createHmac("sha256", secret()).update(data).digest("base64url");
}

export function createSession(user: { id: string; role: Session["role"]; name: string }): Session {
  return { uid: user.id, role: user.role, name: user.name, exp: Math.floor(Date.now() / 1000) + TTL_SECONDS };
}

export function serializeSession(session: Session): string {
  const payload = b64url(JSON.stringify(session));
  return `${payload}.${sign(payload)}`;
}

export function parseSession(cookie: string | undefined): Session | null {
  if (cookie === undefined) return null;
  const [payload, sig] = cookie.split(".");
  if (payload === undefined || sig === undefined) return null;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Session;
    if (typeof session.exp !== "number" || session.exp < Math.floor(Date.now() / 1000)) return null;
    return session;
  } catch {
    return null;
  }
}
