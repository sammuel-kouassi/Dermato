import "server-only";

export const noStore = { "Cache-Control": "no-store, max-age=0" };

export function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: noStore });
}

// Refuse les requêtes envoyées depuis un autre site (protection CSRF).
export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0].trim();
  const host = forwardedHost || request.headers.get("host");
  const forwardedProtocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  const protocol = forwardedProtocol || new URL(request.url).protocol.slice(0, -1);
  const expected = process.env.APP_ORIGIN || (host ? `${protocol}://${host}` : new URL(request.url).origin);
  try {
    return Boolean(origin && new URL(origin).origin === new URL(expected).origin);
  } catch {
    return false;
  }
}

type BodyResult = { ok: true; data: unknown } | { ok: false; response: Response };

export async function readJson(request: Request, maxBytes = 8_192): Promise<BodyResult> {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return { ok: false, response: json({ error: "Format de requête invalide." }, 415) };
  }
  if (Number(request.headers.get("content-length") || 0) > maxBytes) {
    return { ok: false, response: json({ error: "La demande est trop volumineuse." }, 413) };
  }
  const body = await request.text();
  if (new TextEncoder().encode(body).byteLength > maxBytes) {
    return { ok: false, response: json({ error: "La demande est trop volumineuse." }, 413) };
  }
  try {
    return { ok: true, data: JSON.parse(body) };
  } catch {
    return { ok: false, response: json({ error: "La demande est invalide." }, 400) };
  }
}
