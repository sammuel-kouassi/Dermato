export const appointmentStatuses = ["pending", "confirmed", "cancelled"] as const;

export type AppointmentStatus = (typeof appointmentStatuses)[number];

export type AppointmentUpdate = {
  id: string;
  status: AppointmentStatus;
};

export function validateAppointmentUpdate(value: unknown): AppointmentUpdate | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  if (
    typeof input.id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.id) ||
    !appointmentStatuses.includes(input.status as AppointmentStatus)
  ) {
    return null;
  }
  return { id: input.id, status: input.status as AppointmentStatus };
}