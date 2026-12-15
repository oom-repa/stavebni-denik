import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

/** Má e-mail otevřenou pozvánku do deníku? Pak smí projít registrací i mimo ALLOWED_EMAILS. */
export async function hasOpenInvite(email: string): Promise<boolean> {
  const address = email.trim().toLowerCase();
  if (!address) return false;
  try {
    const result = await db().execute(
      sql`SELECT 1 FROM project_invites WHERE lower(email) = ${address} AND accepted_at IS NULL LIMIT 1`,
    );
    return result.rows.length > 0;
  } catch (error) {
    console.error("hasOpenInvite:", error);
    return false;
  }
}
