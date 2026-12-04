import {
  AppointmentError,
  cancelAppointmentByToken,
  getAppointmentByToken,
  rescheduleAppointmentByToken,
} from "@/lib/appointments";
import { notifyPractice } from "@/lib/email";
import { isSameOrigin, json, readJson } from "@/lib/http";
import { isCallOpen } from "@/lib/schedule";
import { isManageTokenShape } from "@/lib/tokens";

// Espace patient par lien personnel : consulter, annuler ou déplacer son rendez-vous.
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: "Origine de la demande non autorisée." }, 403);
  const body = await readJson(request, 2_048);
  if (!body.ok) return body.response;

  const input = (body.data ?? {}) as Record<string, unknown>;
  if (!isManageTokenShape(input.token)) return json({ error: "Ce lien n’est pas valide." }, 404);
  const token = input.token;

  try {
    if (input.action === "view") {
      const found = await getAppointmentByToken(token);
      if (!found) return json({ error: "Ce lien n’est pas valide ou a expiré." }, 404);
      return json({ appointment: found.view, callOpen: isCallOpen(found.view.scheduledAt) });
    }

    if (input.action === "cancel") {
      const cancelled = await cancelAppointmentByToken(token);
      if (!cancelled) return json({ error: "Ce rendez-vous ne peut plus être annulé en ligne. Contactez le cabinet." }, 409);
      await notifyPractice("Rendez-vous annulé par le patient", cancelled).catch(() => false);
      const found = await getAppointmentByToken(token);
      return json({ appointment: found?.view, callOpen: false });
    }

    if (input.action === "reschedule") {
      if (typeof input.scheduledAt !== "string" || !Number.isFinite(Date.parse(input.scheduledAt))) {
        return json({ error: "Choisissez un nouveau créneau." }, 400);
      }
      const moved = await rescheduleAppointmentByToken(token, new Date(input.scheduledAt).toISOString());
      await notifyPractice("Rendez-vous déplacé par le patient", moved).catch(() => false);
      const found = await getAppointmentByToken(token);
      return json({ appointment: found?.view, callOpen: false });
    }

    return json({ error: "Action inconnue." }, 400);
  } catch (error) {
    if (error instanceof AppointmentError) return json({ error: error.message }, error.status);
    return json({ error: "Le service est momentanément indisponible. Réessayez plus tard." }, 503);
  }
}
