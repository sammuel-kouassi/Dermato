import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { checkAdminLoginRateLimit } from "@/lib/admin-login-rate-limit";
import {
  ADMIN_COOKIE_NAME,
  createAdminSession,
  isAdminConfigured,
  isAdminPasswordValid,
  isAdminSessionValid,
  isTrustedAdminOrigin,
} from "@/lib/admin-auth";

const responseHeaders = { "Cache-Control": "no-store, max-age=0" };
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
};

export async function GET() {
  const cookieStore = await cookies();
  const authenticated = isAdminSessionValid(cookieStore.get(ADMIN_COOKIE_NAME)?.value);
  return Response.json({ authenticated }, { headers: responseHeaders });
}

export async function POST(request: Request) {
  if (!isTrustedAdminOrigin(request)) {
    return Response.json({ error: "Origine de la demande non autorisée." }, { status: 403, headers: responseHeaders });
  }
  if (!isAdminConfigured()) {
    return Response.json({ error: "L’accès administrateur n’est pas configuré." }, { status: 503, headers: responseHeaders });
  }
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return Response.json({ error: "Format de requête invalide." }, { status: 415, headers: responseHeaders });
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 4_096) {
    return Response.json({ error: "La demande est trop volumineuse." }, { status: 413, headers: responseHeaders });
  }

  let payload: unknown;
  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).byteLength > 4_096) {
      return Response.json({ error: "La demande est trop volumineuse." }, { status: 413, headers: responseHeaders });
    }
    payload = JSON.parse(body);
  } catch {
    return Response.json({ error: "La demande est invalide." }, { status: 400, headers: responseHeaders });
  }

  const password = payload && typeof payload === "object" && !Array.isArray(payload)
    ? (payload as Record<string, unknown>).password
    : undefined;
  if (typeof password !== "string" || password.length > 256) {
    return Response.json({ error: "Identifiants invalides." }, { status: 401, headers: responseHeaders });
  }
  const clientAddress = request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
    "unknown";
  try {
    if (!(await checkAdminLoginRateLimit(clientAddress))) {
      return Response.json({ error: "Trop de tentatives. Réessayez dans 15 minutes." }, { status: 429, headers: responseHeaders });
    }
  } catch {
    return Response.json({ error: "La connexion administrateur est momentanément indisponible." }, { status: 503, headers: responseHeaders });
  }
  if (!isAdminPasswordValid(password)) {
    return Response.json({ error: "Identifiants invalides." }, { status: 401, headers: responseHeaders });
  }

  const session = createAdminSession();
  const response = NextResponse.json({ authenticated: true }, { headers: responseHeaders });
  response.cookies.set(ADMIN_COOKIE_NAME, session.token, {
    ...cookieOptions,
    maxAge: session.maxAge,
  });
  return response;
}

export async function DELETE(request: Request) {
  if (!isTrustedAdminOrigin(request)) {
    return Response.json({ error: "Origine de la demande non autorisée." }, { status: 403, headers: responseHeaders });
  }
  const response = NextResponse.json({ authenticated: false }, { headers: responseHeaders });
  response.cookies.set(ADMIN_COOKIE_NAME, "", { ...cookieOptions, maxAge: 0 });
  return response;
}