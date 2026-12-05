// Spustí nové SQL soubory z migrations/ (v abecedním pořadí) a zapíše je do tabulky _migrations.
// Na Vercelu běží jen při produkčním buildu, preview deploye databázi nemění.
import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
  console.log(`migrate: přeskočeno (VERCEL_ENV=${process.env.VERCEL_ENV})`);
  process.exit(0);
}

// Migrace přes přímé spojení, ne přes pooler.
const url = process.env.DATABASE_URL.replace("-pooler.", ".");
const client = new pg.Client({ connectionString: url });
await client.connect();
await client.query("SELECT pg_advisory_lock(727272)");
await client.query("CREATE TABLE IF NOT EXISTS _migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");

const dir = new URL("../migrations/", import.meta.url);
const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
const { rows } = await client.query("SELECT name FROM _migrations");
const done = new Set(rows.map((r) => r.name));

for (const file of files.filter((f) => !done.has(f))) {
  const sql = await readFile(new URL(file, dir), "utf8");
  await client.query("BEGIN");
  await client.query(sql);
  await client.query("INSERT INTO _migrations (name) VALUES ($1)", [file]);
  await client.query("COMMIT");
  console.log(`migrate: ${file}`);
}

await client.query("SELECT pg_advisory_unlock(727272)");
await client.end();
console.log("migrate: hotovo");
