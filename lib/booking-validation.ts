import { appointmentKinds, areReasonsAllowed, reasons as reasonList, type AppointmentKind } from "./schedule.ts";

export const appointmentTypes = appointmentKinds;

export type AppointmentType = AppointmentKind;

export type BookingInput = {
  fullName: string;
  email: string;
  phone: string;
  kind: AppointmentType;
  reason: string; // codes séparés par des virgules
  scheduledAt: string;
  timeZone: string;
};

type BookingValidation =
  | { success: true; data: BookingInput }
  | { success: false; message: string };

export function validateBooking(
  value: unknown,
  now = Date.now(),
): BookingValidation {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { success: false, message: "Vérifiez les informations du formulaire." };
  }

  const input = value as Record<string, unknown>;
  const fullName = typeof input.fullName === "string" ? input.fullName.trim().replace(/\s+/g, " ") : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const kind = input.kind;
  const scheduledAt = input.scheduledAt;
  const timeZone = input.timeZone;

  if (typeof input.website === "string" && input.website.trim()) {
    return { success: false, message: "Vérifiez les informations du formulaire." };
  }
  if (input.consent !== true) {
    return { success: false, message: "Votre accord est nécessaire pour traiter la demande." };
  }
  if (fullName.length < 2 || fullName.length > 100 || /[\u0000-\u001f\u007f]/.test(fullName)) {
    return { success: false, message: "Indiquez un nom valide (100 caractères maximum)." };
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { success: false, message: "Indiquez une adresse e-mail valide." };
  }
  if (phone.length < 6 || phone.length > 30 || !/^[+()\d.\-\s]+$/.test(phone) || !/\d/.test(phone)) {
    return { success: false, message: "Indiquez un numéro de téléphone valide." };
  }
  if (!appointmentTypes.includes(kind as AppointmentType)) {
    return { success: false, message: "Choisissez un type de rendez-vous valide." };
  }
  // Accepte « reasons » (liste) ou l’ancien champ « reason » (un seul motif).
  const chosenReasons = Array.isArray(input.reasons) ? input.reasons : typeof input.reason === "string" ? [input.reason] : [];
  if (!areReasonsAllowed(chosenReasons, kind as AppointmentType)) {
    return { success: false, message: "Choisissez entre un et quatre motifs adaptés à ce type de rendez-vous." };
  }
  // Ordre stable, celui de la liste proposée.
  const reason = reasonList.map((item) => item.value).filter((value) => chosenReasons.includes(value)).join(",");
  if (
    typeof scheduledAt !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(scheduledAt)
  ) {
    return { success: false, message: "Choisissez une date et une heure valides." };
  }
  const dateParts = scheduledAt.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/);
  if (!dateParts) {
    return { success: false, message: "Choisissez une date et une heure valides." };
  }
  const [year, month, day, hour, minute, second] = dateParts.slice(1).map(Number);
  const calendarDate = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  if (
    year < 2000 ||
    calendarDate.getUTCFullYear() !== year ||
    calendarDate.getUTCMonth() !== month - 1 ||
    calendarDate.getUTCDate() !== day ||
    calendarDate.getUTCHours() !== hour ||
    calendarDate.getUTCMinutes() !== minute ||
    calendarDate.getUTCSeconds() !== second
  ) {
    return { success: false, message: "Choisissez une date et une heure valides." };
  }
  const appointmentTime = Date.parse(scheduledAt);
  if (!Number.isFinite(appointmentTime) || appointmentTime < now + 5 * 60 * 1000) {
    return { success: false, message: "Le créneau doit être situé dans le futur." };
  }
  if (typeof timeZone !== "string" || timeZone.length > 80) {
    return { success: false, message: "Le fuseau horaire est invalide." };
  }
  try {
    new Intl.DateTimeFormat("fr-FR", { timeZone }).format(new Date(appointmentTime));
  } catch {
    return { success: false, message: "Le fuseau horaire est invalide." };
  }

  return {
    success: true,
    data: {
      fullName,
      email,
      phone,
      kind: kind as AppointmentType,
      reason,
      scheduledAt: new Date(appointmentTime).toISOString(),
      timeZone,
    },
  };
}