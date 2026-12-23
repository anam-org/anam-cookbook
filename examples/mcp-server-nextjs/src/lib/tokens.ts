// Server only. Signs short-lived tokens that say who the user is.
import { createHmac, timingSafeEqual } from "node:crypto";

/** "app" is the browser's sign-in cookie. "mcp" is what Anam sends to the MCP server. */
type Audience = "app" | "mcp";

function sign(payload: string) {
  const secret = process.env.APP_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("Set APP_SECRET to at least 32 random characters.");
  }
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createToken(userId: string, audience: Audience, minutes: number) {
  const claims = { userId, audience, expires: Date.now() + minutes * 60_000 };
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

/** Returns the user ID, or null if the token is forged, expired or for something else. */
export function readToken(token: string | undefined, audience: Audience): string | null {
  const [payload, signature] = token?.split(".") ?? [];
  if (!payload || !signature) return null;

  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
  return claims.audience === audience && claims.expires > Date.now() ? claims.userId : null;
}
