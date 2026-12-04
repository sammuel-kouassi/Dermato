import { createHmac, createHash, timingSafeEqual } from "node:crypto";

export const ADMIN_SESSION_DURATION_SECONDS = 8 * 60 * 60;

export function verifyAdminPassword(candidate: string, configuredPassword: string) {
  if (!configuredPassword || configuredPassword.length < 16 || candidate.length > 256) return false;
  const candidateHash = createHash("sha256").update(candidate).digest();
  const configuredHash = createHash("sha256").update(configuredPassword).digest();
  return timingSafeEqual(candidateHash, configuredHash);
}

export function createAdminSessionToken(secret: string, now = Date.now()) {
  const expiresAt = Math.floor(now / 1000) + ADMIN_SESSION_DURATION_SECONDS;
  const signature = createHmac("sha256", secret).update(`admin-session:${expiresAt}`).digest("base64url");
  return `${expiresAt}.${signature}`;
}

export function verifyAdminSessionToken(token: string | undefined, secret: string, now = Date.now()) {
  if (!token || secret.length < 32) return false;
  const match = token.match(/^(\d{10})\.([A-Za-z0-9_-]{43})$/);
  if (!match || Number(match[1]) <= Math.floor(now / 1000)) return false;

  const expected = createHmac("sha256", secret).update(`admin-session:${match[1]}`).digest();
  const supplied = Buffer.from(match[2], "base64url");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}