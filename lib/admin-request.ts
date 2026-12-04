import "server-only";

import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, isAdminSessionValid, isTrustedAdminOrigin } from "./admin-auth";
import { json } from "./http";

// Renvoie une réponse d'erreur si la requête n'est pas celle d'un administrateur connecté.
export async function denyUnlessAdmin(request: Request, { mutating }: { mutating: boolean }) {
  if (mutating && !isTrustedAdminOrigin(request)) {
    return json({ error: "Origine de la demande non autorisée." }, 403);
  }
  const cookieStore = await cookies();
  if (!isAdminSessionValid(cookieStore.get(ADMIN_COOKIE_NAME)?.value)) {
    return json({ error: "Authentification requise." }, 401);
  }
  return null;
}
