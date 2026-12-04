import "server-only";

import { createHmac, randomUUID } from "node:crypto";
import type { AppointmentStatus } from "./admin-validation";
import { isSlotAvailable } from "./availability";
import type { BookingInput } from "./booking-validation";
import { AppointmentError, getHashSecret, getSql, hasUniqueViolation } from "./db";
import type { AppointmentKind } from "./schedule";
import { hashManageToken, manageTokenFor } from "./tokens";

export function manageTokenForAppointment(id: string) {
  return manageTokenFor(id, getHashSecret());
}

export { AppointmentError };

export type AdminAppointment = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  kind: AppointmentKind;
  reason: string;
  scheduledAt: string;
  timeZone: string;
  status: AppointmentStatus;
  createdAt: string;
  cancelledBy: "patient" | "cabinet" | null;
};

// Ce que le patient voit avec son lien : pas d'identifiant interne.
export type PatientAppointment = {
  firstName: string;
  kind: AppointmentKind;
  reason: string;
  scheduledAt: string;
  status: AppointmentStatus;
  cancelledBy: "patient" | "cabinet" | null;
};

const adminColumns = `
  id, full_name AS "fullName", email, phone, kind, reason,
  scheduled_at AS "scheduledAt", time_zone AS "timeZone", status,
  created_at AS "createdAt", cancelled_by AS "cancelledBy"
`;

function toPatientView(row: Record<string, unknown>): PatientAppointment {
  return {
    firstName: String(row.fullName).split(" ")[0],
    kind: row.kind as AppointmentKind,
    reason: String(row.reason),
    scheduledAt: new Date(row.scheduledAt as string).toISOString(),
    status: row.status as AppointmentStatus,
    cancelledBy: (row.cancelledBy as PatientAppointment["cancelledBy"]) ?? null,
  };
}

export async function createAppointment(input: BookingInput) {
  const sql = getSql();
  const emailHash = createHmac("sha256", getHashSecret()).update(input.email).digest("hex");
  const attempts = await sql`
    WITH cleaned AS (
      DELETE FROM appointment_rate_limits
      WHERE bucket_start < NOW() - INTERVAL '1 day'
    ), attempted AS (
      INSERT INTO appointment_rate_limits (email_hash, bucket_start, attempts)
      VALUES (
        ${emailHash},
        date_trunc('hour', NOW()) + floor(EXTRACT(MINUTE FROM NOW()) / 10) * INTERVAL '10 minutes',
        1
      )
      ON CONFLICT (email_hash, bucket_start)
      DO UPDATE SET attempts = appointment_rate_limits.attempts + 1
      WHERE appointment_rate_limits.attempts < 3
      RETURNING attempts
    )
    SELECT attempts FROM attempted
  `;
  if (attempts.length === 0) {
    throw new AppointmentError("Trop de demandes. Réessayez dans quelques minutes.", 429);
  }

  if (!(await isSlotAvailable(input.scheduledAt))) {
    throw new AppointmentError("Ce créneau n’est plus disponible. Choisissez-en un autre.", 409);
  }

  const id = randomUUID();
  const manageToken = manageTokenForAppointment(id);
  try {
    const rows = await sql`
      INSERT INTO appointments (id, full_name, email, phone, kind, reason, scheduled_at, time_zone, consent_at, manage_token_hash)
      VALUES (
        ${id}::uuid, ${input.fullName}, ${input.email}, ${input.phone}, ${input.kind}, ${input.reason},
        ${input.scheduledAt}, ${input.timeZone}, NOW(), ${hashManageToken(manageToken)}
      )
      RETURNING id
    `;
    return { id: rows[0].id as string, manageToken };
  } catch (error) {
    if (hasUniqueViolation(error)) {
      throw new AppointmentError("Ce créneau vient d’être réservé. Choisissez-en un autre.", 409);
    }
    throw error;
  }
}

export async function listAppointments() {
  const sql = getSql();
  const rows = await sql.query(`
    SELECT ${adminColumns} FROM appointments
    ORDER BY (scheduled_at >= NOW() - INTERVAL '1 day') DESC,
      CASE WHEN scheduled_at >= NOW() - INTERVAL '1 day' THEN scheduled_at END ASC,
      scheduled_at DESC
    LIMIT 300
  `);
  return rows as unknown as AdminAppointment[];
}

export async function getAppointmentById(id: string) {
  const sql = getSql();
  const rows = await sql.query(`SELECT ${adminColumns}, call_room_url AS "callRoomUrl" FROM appointments WHERE id = $1::uuid`, [id]);
  return rows[0] as (AdminAppointment & { callRoomUrl: string | null }) | undefined;
}

// $2 est converti en text partout : sans cela, Postgres refuse la requête (« inconsistent types deduced for parameter $2 »).
export async function updateAppointmentStatus(id: string, status: AppointmentStatus) {
  const sql = getSql();
  const rows = await sql.query(
    `
      UPDATE appointments SET
        status = $2::text,
        updated_at = NOW(),
        confirmed_at = CASE WHEN $2::text = 'confirmed' THEN NOW() ELSE confirmed_at END,
        cancelled_at = CASE WHEN $2::text = 'cancelled' THEN NOW() ELSE NULL END,
        cancelled_by = CASE WHEN $2::text = 'cancelled' THEN 'cabinet' ELSE NULL END
      WHERE id = $1::uuid
      RETURNING ${adminColumns}
    `,
    [id, status],
  );
  return rows[0] as AdminAppointment | undefined;
}

async function findByToken(token: string) {
  const sql = getSql();
  const rows = await sql.query(
    `SELECT ${adminColumns}, call_room_url AS "callRoomUrl" FROM appointments WHERE manage_token_hash = $1`,
    [hashManageToken(token)],
  );
  return rows[0] as (AdminAppointment & { callRoomUrl: string | null }) | undefined;
}

export async function getAppointmentByToken(token: string) {
  const row = await findByToken(token);
  return row ? { appointment: row, view: toPatientView(row) } : undefined;
}

export async function cancelAppointmentByToken(token: string) {
  const sql = getSql();
  const rows = await sql.query(
    `
      UPDATE appointments SET status = 'cancelled', cancelled_at = NOW(), cancelled_by = 'patient', updated_at = NOW()
      WHERE manage_token_hash = $1 AND status IN ('pending', 'confirmed') AND scheduled_at > NOW()
      RETURNING ${adminColumns}
    `,
    [hashManageToken(token)],
  );
  return rows[0] as AdminAppointment | undefined;
}

export async function rescheduleAppointmentByToken(token: string, scheduledAt: string) {
  const current = await findByToken(token);
  if (!current || !["pending", "confirmed"].includes(current.status) || Date.parse(current.scheduledAt) <= Date.now()) {
    throw new AppointmentError("Ce rendez-vous ne peut plus être déplacé. Contactez le cabinet.", 409);
  }
  if (!(await isSlotAvailable(scheduledAt, Date.now(), current.id))) {
    throw new AppointmentError("Ce créneau n’est plus disponible. Choisissez-en un autre.", 409);
  }
  const sql = getSql();
  try {
    // Un rendez-vous déplacé repasse « à confirmer » : le cabinet valide le nouvel horaire.
    const rows = await sql.query(
      `
        UPDATE appointments SET scheduled_at = $2, status = 'pending', confirmed_at = NULL, call_room_url = NULL, updated_at = NOW()
        WHERE id = $1::uuid
        RETURNING ${adminColumns}
      `,
      [current.id, scheduledAt],
    );
    return rows[0] as AdminAppointment;
  } catch (error) {
    if (hasUniqueViolation(error)) {
      throw new AppointmentError("Ce créneau vient d’être réservé. Choisissez-en un autre.", 409);
    }
    throw error;
  }
}

export async function saveCallRoomUrl(id: string, url: string) {
  const sql = getSql();
  await sql`UPDATE appointments SET call_room_url = ${url}, updated_at = NOW() WHERE id = ${id}::uuid`;
}
