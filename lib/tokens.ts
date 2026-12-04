import { createHash, createHmac } from "node:crypto";

// Lien personnel du patient : HMAC (256 bits) de l'identifiant du rendez-vous avec un secret serveur.
// Impossible à deviner sans le secret, et recalculable pour le renvoyer par e-mail. Seule l'empreinte est en base.
export function manageTokenFor(appointmentId: string, secret: string) {
  return createHmac("sha256", secret).update(`manage:${appointmentId}`).digest("base64url");
}

export function hashManageToken(token: string) {
  return createHash("sha256").update(`manage:${token}`).digest("hex");
}

export function isManageTokenShape(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
}
