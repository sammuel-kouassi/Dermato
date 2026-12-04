import "server-only";

import { neon } from "@neondatabase/serverless";

export class AppointmentError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export function getSql() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new AppointmentError("Le service de réservation n'est pas configuré.", 503);
  }
  return neon(databaseUrl);
}

export function getHashSecret() {
  const secret = process.env.BOOKING_HASH_SECRET;
  if (!secret || secret.length < 32) {
    throw new AppointmentError("Le service de réservation n'est pas configuré.", 503);
  }
  return secret;
}

export function hasUniqueViolation(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}
