import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

// Limit odeslání zpětné vazby: na adresu a na účet za 10 minut a denní strop na celou appku,
// aby nikdo nezaplnil tabulku ani repo se zpětnou vazbou. Adresa se ukládá jen jako otisk, po dni se maže.

const WINDOW_MINUTES = 10;

/** Časový limit volání GitHubu; po něm zůstane hlášení jen v databázi. */
export const GITHUB_TIMEOUT_MS = 10_000;

const LIMIT_MESSAGE = "Zpětné vazby je teď moc. Zkuste to prosím za chvíli znovu.";
const DAILY_MESSAGE = "Pro dnešek už zpětnou vazbu nepřijímáme. Zkuste to prosím zítra.";

const positive = (value: string | undefined, fallback: number) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

export function feedbackLimits(env: Record<string, string | undefined> = process.env) {
  return { perWindow: positive(env.FEEDBACK_LIMIT, 5), perDay: positive(env.FEEDBACK_DAILY_LIMIT_TOTAL, 200) };
}

/** Adresa klienta. Vercel ji dává do x-real-ip; jinde (Cloud Run) platí poslední položka, první jde podvrhnout. */
export function clientIp(headers: Pick<Headers, "get">, env: Record<string, string | undefined> = process.env) {
  const real = env.VERCEL ? headers.get("x-real-ip") : null;
  return real?.trim() || headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "neznámá";
}

/** Rozhodnutí podle počtů už přijatých hlášení; null = smí projít. */
export function limitMessage(counts: { ip: number; user: number; day: number }, limits = feedbackLimits()) {
  if (counts.day >= limits.perDay) return DAILY_MESSAGE;
  if (counts.ip >= limits.perWindow || counts.user >= limits.perWindow) return LIMIT_MESSAGE;
  return null;
}

/** Započítá odeslání. Vrací hlášku, když je nad limit (pak se nemá uložit ani poslat), jinak null. */
export async function takeFeedbackSlot<T extends Record<string, unknown>>(
  db: NodePgDatabase<T>,
  headers: Pick<Headers, "get">,
  userId: string | null | undefined,
): Promise<string | null> {
  const ipHash = createHash("sha256").update(`${process.env.DATABASE_URL}|${clientIp(headers)}`).digest("hex");
  const user = userId ?? null;
  const take = db.transaction(async (tx) => {
    // Zámek, aby souběžná odeslání nepřekročila limit.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('feedback_hits'))`);
    await tx.execute(sql`DELETE FROM feedback_hits WHERE created_at < now() - interval '1 day'`);
    const { rows } = await tx.execute<{ ip: number; user: number; day: number }>(sql`
      SELECT count(*) FILTER (WHERE recent AND ip_hash = ${ipHash})::int AS ip,
             count(*) FILTER (WHERE recent AND user_id = ${user}::text)::int AS "user",
             count(*)::int AS day
      FROM (SELECT *, created_at > now() - make_interval(mins => ${WINDOW_MINUTES}::int) AS recent FROM feedback_hits) h`);
    const message = limitMessage(rows[0]);
    if (!message) await tx.execute(sql`INSERT INTO feedback_hits (ip_hash, user_id) VALUES (${ipHash}, ${user}::text)`);
    return message;
  });
  return take.catch((error) => {
    // Porucha počítadla (např. preview bez migrace) nesmí zahodit zpětnou vazbu.
    console.error("limit zpětné vazby nejde ověřit", error);
    return null;
  });
}
