// Applique dans l'ordre les fichiers db/migrations/*.sql non encore appliqués.
// Utilise la connexion directe (non poolée) recommandée par Neon pour les migrations.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { Pool } from "@neondatabase/serverless";

const connectionString = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL_UNPOOLED ou DATABASE_URL doit être défini (voir .env.local).");
  process.exit(1);
}

const dir = join(import.meta.dirname, "..", "db", "migrations");
const pool = new Pool({ connectionString });
const client = await pool.connect();

try {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  const { rows } = await client.query("SELECT name FROM schema_migrations");
  const applied = new Set(rows.map((row) => row.name));
  const files = (await readdir(dir)).filter((file) => file.endsWith(".sql")).sort();

  let count = 0;
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await readFile(join(dir, file), "utf8");
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
      await client.query("COMMIT");
      console.log(`✓ ${file}`);
      count += 1;
    } catch (error) {
      await client.query("ROLLBACK");
      throw new Error(`Échec de ${file} : ${error.message}`);
    }
  }
  console.log(count ? `${count} migration(s) appliquée(s).` : "Base déjà à jour.");
} finally {
  client.release();
  await pool.end();
}
