import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, isAdminSessionValid, isTrustedAdminOrigin } from "@/lib/admin-auth";
import {
  AppointmentError,
  getAppointmentById,
  listAppointments,
  manageTokenForAppointment,
  updateAppointmentStatus,
} from "@/lib/appointments";
import { sendCancelledByPractice, sendConfirmed } from "@/lib/email";
import { validateAppointmentUpdate } from "@/lib/admin-validation";

const responseHeaders = { "Cache-Control": "private, no-store, max-age=0" };

async function isAuthenticated() {
  const cookieStore = await cookies();
  return isAdminSessionValid(cookieStore.get(ADMIN_COOKIE_NAME)?.value);
}

export async function GET() {
  if (!(await isAuthenticated())) {
    return Response.json({ error: "Authentification requise." }, { status: 401, headers: responseHeaders });
  }
  try {
    const appointments = await listAppointments();
    return Response.json({ appointments }, { headers: responseHeaders });
  } catch (error) {
    const status = error instanceof AppointmentError ? error.status : 503;
    return Response.json({ error: "Les rendez-vous sont momentanément indisponibles." }, { status, headers: responseHeaders });
  }
}

export async function PATCH(request: Request) {
  if (!isTrustedAdminOrigin(request)) {
    return Response.json({ error: "Origine de la demande non autorisée." }, { status: 403, headers: responseHeaders });
  }
  if (!(await isAuthenticated())) {
    return Response.json({ error: "Authentification requise." }, { status: 401, headers: responseHeaders });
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

  const update = validateAppointmentUpdate(payload);
  if (!update) {
    return Response.json({ error: "Le rendez-vous ou son statut est invalide." }, { status: 400, headers: responseHeaders });
  }

  try {
    const previous = await getAppointmentById(update.id);
    const appointment = await updateAppointmentStatus(update.id, update.status);
    if (!appointment) {
      return Response.json({ error: "Rendez-vous introuvable." }, { status: 404, headers: responseHeaders });
    }
    // Le patient est prévenu seulement quand le statut change vraiment.
    let emailSent: boolean | null = null;
    if (previous?.status !== appointment.status && Date.parse(appointment.scheduledAt) > Date.now() - 3_600_000) {
      if (appointment.status === "confirmed") {
        emailSent = await sendConfirmed(appointment, manageTokenForAppointment(appointment.id)).catch(() => false);
      } else if (appointment.status === "cancelled") {
        emailSent = await sendCancelledByPractice(appointment).catch(() => false);
      }
    }
    return Response.json({ appointment, emailSent }, { headers: responseHeaders });
  } catch (error) {
    const status = error instanceof AppointmentError ? error.status : 503;
    return Response.json({ error: "Le statut n’a pas pu être modifié." }, { status, headers: responseHeaders });
  }
}