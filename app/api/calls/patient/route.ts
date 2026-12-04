import { AppointmentError, getAppointmentByToken, saveCallRoomUrl } from "@/lib/appointments";
import { createMeetingToken, ensureRoom } from "@/lib/daily";
import { isSameOrigin, json, readJson } from "@/lib/http";
import { CALL_OPENS_MINUTES_BEFORE, isCallOpen } from "@/lib/schedule";
import { isManageTokenShape } from "@/lib/tokens";

// Le patient rejoint sa téléconsultation avec son lien personnel, uniquement pendant le créneau.
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return json({ error: "Origine de la demande non autorisée." }, 403);
  const body = await readJson(request, 1_024);
  if (!body.ok) return body.response;
  const input = (body.data ?? {}) as Record<string, unknown>;
  if (!isManageTokenShape(input.token)) return json({ error: "Ce lien n’est pas valide." }, 404);

  try {
    const found = await getAppointmentByToken(input.token);
    if (!found) return json({ error: "Ce lien n’est pas valide ou a expiré." }, 404);
    const { appointment } = found;
    if (appointment.kind === "in_person") return json({ error: "Ce rendez-vous a lieu au cabinet." }, 409);
    if (appointment.status !== "confirmed") {
      return json({ error: "La consultation n’est pas encore confirmée par le cabinet." }, 409);
    }
    if (!isCallOpen(appointment.scheduledAt)) {
      return json({ error: `La salle ouvre ${CALL_OPENS_MINUTES_BEFORE} minutes avant l’heure du rendez-vous.` }, 409);
    }

    const url = await ensureRoom(appointment.id, appointment.scheduledAt, appointment.kind);
    if (url !== appointment.callRoomUrl) await saveCallRoomUrl(appointment.id, url);
    const token = await createMeetingToken({
      appointmentId: appointment.id,
      scheduledAt: appointment.scheduledAt,
      kind: appointment.kind,
      userName: appointment.fullName,
      isOwner: false,
    });
    return json({ url, token, kind: appointment.kind, userName: appointment.fullName });
  } catch (error) {
    if (error instanceof AppointmentError) return json({ error: error.message }, error.status);
    return json({ error: "La consultation est momentanément indisponible." }, 503);
  }
}
