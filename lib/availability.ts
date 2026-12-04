import "server-only";

import { getSql } from "./db";
import {
  BOOKING_HORIZON_DAYS,
  addDays,
  buildSlots,
  isDateString,
  isTimeString,
  todayInZone,
  type AvailabilityException,
  type AvailabilityRule,
} from "./schedule";

export async function getAvailabilitySettings() {
  const sql = getSql();
  const [rules, exceptions] = await Promise.all([
    sql`
      SELECT weekday, to_char(start_time, 'HH24:MI') AS "startTime", to_char(end_time, 'HH24:MI') AS "endTime",
        slot_minutes AS "slotMinutes"
      FROM availability_rules ORDER BY weekday, start_time
    `,
    sql`
      SELECT to_char(starts_on, 'YYYY-MM-DD') AS "startsOn", to_char(ends_on, 'YYYY-MM-DD') AS "endsOn", label
      FROM availability_exceptions
      WHERE ends_on >= CURRENT_DATE - 1
      ORDER BY starts_on
    `,
  ]);
  return {
    rules: rules as unknown as AvailabilityRule[],
    exceptions: exceptions as unknown as AvailabilityException[],
  };
}

async function takenSlots(fromIso: string, toIso: string, excludeId?: string) {
  const sql = getSql();
  const rows = await sql`
    SELECT scheduled_at AS "scheduledAt" FROM appointments
    WHERE status IN ('pending', 'confirmed')
      AND scheduled_at >= ${fromIso}::timestamptz AND scheduled_at < ${toIso}::timestamptz
      AND (${excludeId ?? null}::uuid IS NULL OR id <> ${excludeId ?? null}::uuid)
  `;
  return rows.map((row) => new Date(row.scheduledAt as string).toISOString());
}

export async function listAvailableSlots(from: string, days: number, now = Date.now()) {
  const today = todayInZone(now);
  const start = isDateString(from) && from > today ? from : today;
  const lastDay = addDays(today, BOOKING_HORIZON_DAYS);
  const span = Math.max(0, Math.min(days, 31, Math.round((Date.parse(lastDay) - Date.parse(start)) / 86_400_000) + 1));
  const { rules, exceptions } = await getAvailabilitySettings();
  const taken = await takenSlots(`${addDays(start, -1)}T00:00:00Z`, `${addDays(start, span + 1)}T00:00:00Z`);
  return {
    from: start,
    lastDay,
    days: buildSlots({ from: start, days: span, rules, exceptions, taken, now }),
  };
}

// Revérifie côté serveur qu'un créneau proposé existe et est libre.
export async function isSlotAvailable(scheduledAt: string, now = Date.now(), excludeAppointmentId?: string) {
  const instant = Date.parse(scheduledAt);
  if (!Number.isFinite(instant)) return false;
  const date = todayInZone(instant);
  if (date > addDays(todayInZone(now), BOOKING_HORIZON_DAYS)) return false;
  const { rules, exceptions } = await getAvailabilitySettings();
  const taken = await takenSlots(`${addDays(date, -1)}T00:00:00Z`, `${addDays(date, 2)}T00:00:00Z`, excludeAppointmentId);
  const [day] = buildSlots({ from: date, days: 1, rules, exceptions, taken, now });
  return day.slots.includes(new Date(instant).toISOString());
}

export type AvailabilityInput = { rules: AvailabilityRule[]; exceptions: AvailabilityException[] };

export function validateAvailabilityInput(value: unknown): AvailabilityInput | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  if (!Array.isArray(input.rules) || !Array.isArray(input.exceptions)) return null;
  if (input.rules.length > 70 || input.exceptions.length > 100) return null;

  const rules: AvailabilityRule[] = [];
  for (const raw of input.rules) {
    const rule = raw as Record<string, unknown>;
    const weekday = Number(rule.weekday);
    const slotMinutes = Number(rule.slotMinutes);
    if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) return null;
    if (!isTimeString(rule.startTime) || !isTimeString(rule.endTime) || rule.startTime >= rule.endTime) return null;
    if (!Number.isInteger(slotMinutes) || slotMinutes < 10 || slotMinutes > 120) return null;
    rules.push({ weekday, startTime: rule.startTime, endTime: rule.endTime, slotMinutes });
  }
  const exceptions: AvailabilityException[] = [];
  for (const raw of input.exceptions) {
    const exception = raw as Record<string, unknown>;
    if (!isDateString(exception.startsOn) || !isDateString(exception.endsOn) || exception.endsOn < exception.startsOn) return null;
    const label = typeof exception.label === "string" ? exception.label.trim().slice(0, 120) : "";
    exceptions.push({ startsOn: exception.startsOn, endsOn: exception.endsOn, label });
  }
  return { rules, exceptions };
}

export async function saveAvailability({ rules, exceptions }: AvailabilityInput) {
  const sql = getSql();
  await sql.transaction([
    sql`DELETE FROM availability_rules`,
    ...rules.map((rule) => sql`
      INSERT INTO availability_rules (weekday, start_time, end_time, slot_minutes)
      VALUES (${rule.weekday}, ${rule.startTime}::time, ${rule.endTime}::time, ${rule.slotMinutes})
    `),
    sql`DELETE FROM availability_exceptions WHERE ends_on >= CURRENT_DATE - 1`,
    ...exceptions.map((exception) => sql`
      INSERT INTO availability_exceptions (starts_on, ends_on, label)
      VALUES (${exception.startsOn}::date, ${exception.endsOn}::date, ${exception.label ?? ""})
    `),
  ]);
}
