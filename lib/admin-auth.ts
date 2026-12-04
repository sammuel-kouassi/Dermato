import "server-only";

import {
  ADMIN_SESSION_DURATION_SECONDS,
  createAdminSessionToken,
  verifyAdminPassword,
  verifyAdminSessionToken,
} from "./admin-security";

export const ADMIN_COOKIE_NAME = "dermaproche_admin";

export function isAdminConfigured() {
  return Boolean(
    process.env.ADMIN_PASSWORD &&
      process.env.ADMIN_PASSWORD.length >= 16 &&
      process.env.ADMIN_SESSION_SECRET &&
      process.env.ADMIN_SESSION_SECRET.length >= 32,
  );
}

export function isAdminPasswordValid(password: string) {
  return verifyAdminPassword(password, process.env.ADMIN_PASSWORD || "");
}

export function createAdminSession() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("Configuration de session administrateur invalide.");
  return {
    token: createAdminSessionToken(secret),
    maxAge: ADMIN_SESSION_DURATION_SECONDS,
  };
}

export function isAdminSessionValid(token: string | undefined) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  return Boolean(secret && verifyAdminSessionToken(token, secret));
}

export function isTrustedAdminOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const expectedOrigin = process.env.APP_ORIGIN || new URL(request.url).origin;

  try {
    const expected = new URL(expectedOrigin);
    return Boolean(origin && new URL(origin).origin === expected.origin && ["http:", "https:"].includes(expected.protocol));
  } catch {
    return false;
  }
}