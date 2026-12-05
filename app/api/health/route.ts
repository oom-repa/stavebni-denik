import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

/** Rychlá kontrola nasazení: databáze, poslední migrace a přítomnost proměnných (jen ano/ne). */
export async function GET() {
  const env = Object.fromEntries(
    ["DATABASE_URL", "NEON_AUTH_BASE_URL", "STORAGE_ENDPOINT", "STORAGE_ACCESS_KEY_ID", "STORAGE_SECRET_ACCESS_KEY"].map((k) => [k, Boolean(process.env[k])]),
  );
  try {
    const { rows } = await db().execute(sql`SELECT max(name) AS migration FROM _migrations`);
    return Response.json({ ok: true, migration: rows[0]?.migration ?? null, env });
  } catch (error) {
    console.error("health", error); // podrobnosti jen do logu, ven nic
    return Response.json({ ok: false }, { status: 500 });
  }
}
