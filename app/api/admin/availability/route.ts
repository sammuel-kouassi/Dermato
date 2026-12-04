import { denyUnlessAdmin } from "@/lib/admin-request";
import { getAvailabilitySettings, saveAvailability, validateAvailabilityInput } from "@/lib/availability";
import { AppointmentError } from "@/lib/db";
import { json, readJson } from "@/lib/http";

export async function GET(request: Request) {
  const denied = await denyUnlessAdmin(request, { mutating: false });
  if (denied) return denied;
  try {
    return json(await getAvailabilitySettings());
  } catch (error) {
    return json({ error: "Les horaires sont momentanément indisponibles." }, error instanceof AppointmentError ? error.status : 503);
  }
}

export async function PUT(request: Request) {
  const denied = await denyUnlessAdmin(request, { mutating: true });
  if (denied) return denied;
  const body = await readJson(request, 16_384);
  if (!body.ok) return body.response;
  const input = validateAvailabilityInput(body.data);
  if (!input) return json({ error: "Vérifiez les horaires : début avant fin, durée entre 10 et 120 minutes, dates valides." }, 400);
  try {
    await saveAvailability(input);
    return json(await getAvailabilitySettings());
  } catch (error) {
    return json({ error: "Les horaires n’ont pas pu être enregistrés." }, error instanceof AppointmentError ? error.status : 503);
  }
}
