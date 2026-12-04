import "server-only";

import { createHmac } from "node:crypto";
import { neon } from "@neondatabase/serverless";

export async function checkAdminLoginRateLimit(clientAddress: string) {
  const databaseUrl = process.env.DATABASE_URL;
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!databaseUrl || !secret || secret.length < 32) throw new Error("Configuration de limitation de connexion indisponible.");

  const addressHash = createHmac("sha256", secret).update(clientAddress).digest("hex");
  const sql = neon(databaseUrl);
  const rows = await sql`
    WITH cleaned AS (
      DELETE FROM admin_login_rate_limits
      WHERE window_started_at < NOW() - INTERVAL '1 day'
    ), attempted AS (
      INSERT INTO admin_login_rate_limits (address_hash, window_started_at, attempts)
      VALUES (${addressHash}, NOW(), 1)
      ON CONFLICT (address_hash)
      DO UPDATE SET
        window_started_at = CASE
          WHEN admin_login_rate_limits.window_started_at < NOW() - INTERVAL '15 minutes' THEN NOW()
          ELSE admin_login_rate_limits.window_started_at
        END,
        attempts = CASE
          WHEN admin_login_rate_limits.window_started_at < NOW() - INTERVAL '15 minutes' THEN 1
          ELSE admin_login_rate_limits.attempts + 1
        END
      WHERE admin_login_rate_limits.attempts < 5
        OR admin_login_rate_limits.window_started_at < NOW() - INTERVAL '15 minutes'
      RETURNING attempts
    )
    SELECT attempts FROM attempted
  `;

  return rows.length > 0;
}