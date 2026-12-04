import { denyUnlessAdmin } from "@/lib/admin-request";
import { AppointmentError, getAppointmentById, saveCallRoomUrl } from "@/lib/appointments";
import { createMeetingToken, ensureRoom } from "@/lib/daily";
import { json, readJson } from "@/lib/http";
import { practice } from "@/lib/practice";
import { isCallOpen } from "@/lib/schedule";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// La dermatologue ouvre la salle (rôle d'hôte) pour un rendez-vous à distance confirmé.
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin(request, { mutating: true });
  if (denied) return denied;
  const body = await readJson(request, 1_024);
  if (!body.ok) return body.response;
  const id = (body.data as Record<string, unknown> | null)?.id;
  if (typeof id !== "string" || !UUID_RE.test(id)) return json({ error: "Rendez-vous invalide." }, 400);

  try {
    const appointment = await getAppointmentById(id);
    if (!appointment) return json({ error: "Rendez-vous introuvable." }, 404);
    if (appointment.kind === "in_person") return json({ error: "Ce rendez-vous a lieu au cabinet." }, 409);
    if (appointment.status !== "confirmed") return json({ error: "Confirmez d’abord le rendez-vous." }, 409);
    if (!isCallOpen(appointment.scheduledAt)) {
      return json({ error: "La salle ouvre 15 minutes avant le rendez-vous et ferme une heure après." }, 409);
    }
    const url = await ensureRoom(appointment.id, appointment.scheduledAt, appointment.kind);
    if (url !== appointment.callRoomUrl) await saveCallRoomUrl(appointment.id, url);
    const token = await createMeetingToken({
      appointmentId: appointment.id,
      scheduledAt: appointment.scheduledAt,
      kind: appointment.kind,
      userName: practice.doctor,
      isOwner: true,
    });
    return json({ url, token, kind: appointment.kind, patient: appointment.fullName, scheduledAt: appointment.scheduledAt });
  } catch (error) {
    if (error instanceof AppointmentError) return json({ error: error.message }, error.status);
    return json({ error: "La consultation est momentanément indisponible." }, 503);
  }
}
