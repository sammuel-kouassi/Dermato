import { AppointmentError, createAppointment } from "@/lib/appointments";
import { validateBooking } from "@/lib/booking-validation";
import { notifyPractice, sendRequestReceived } from "@/lib/email";
import { isSameOrigin, json, readJson } from "@/lib/http";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return json({ error: "Origine de la demande non autorisée." }, 403);
  }
  const body = await readJson(request);
  if (!body.ok) return body.response;

  const validation = validateBooking(body.data);
  if (!validation.success) {
    return json({ error: validation.message }, 400);
  }

  try {
    const { id, manageToken } = await createAppointment(validation.data);
    // Les e-mails ne bloquent jamais la réservation.
    await Promise.allSettled([
      sendRequestReceived(validation.data, manageToken),
      notifyPractice("Nouvelle demande de rendez-vous", validation.data),
    ]);
    return json({ id, status: "pending", manageToken }, 201);
  } catch (error) {
    if (error instanceof AppointmentError) {
      return json({ error: error.message }, error.status);
    }
    return json({ error: "La réservation est momentanément indisponible. Réessayez plus tard." }, 503);
  }
}
