import { listAvailableSlots } from "@/lib/availability";
import { AppointmentError } from "@/lib/db";
import { json } from "@/lib/http";

// Créneaux libres publics : aucune donnée patient, seulement des horaires.
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const from = params.get("from") ?? "";
  const days = Math.min(Math.max(Number(params.get("days")) || 7, 1), 31);
  try {
    return json(await listAvailableSlots(from, days));
  } catch (error) {
    const status = error instanceof AppointmentError ? error.status : 503;
    return json({ error: "Les disponibilités sont momentanément indisponibles." }, status);
  }
}
