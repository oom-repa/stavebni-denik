import { sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { demoPassword } from "@/lib/demo-account";
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts";

// Demo účty v Neon Auth: vznikají samy (bez registrace) při prvním demo přihlášení
// a při „Přegenerovat demo data“. Volá se přímo handler Neon Auth na serveru.

/** POST na Neon Auth přes náš handler (`/api/auth/<path>`), s hlavičkami původního požadavku (Origin). */
export function authPost(request: Request, path: string, body: Record<string, unknown>, keepCookies = false) {
  const headers = new Headers(request.headers);
  headers.delete("content-length");
  headers.set("content-type", "application/json");
  if (!keepCookies) headers.delete("cookie");
  const url = new URL(`/api/auth/${path}`, request.url);
  return auth()
    .handler()
    .POST(new Request(url, { method: "POST", headers, body: JSON.stringify(body) }), {
      params: Promise.resolve({ path: path.split("/") }),
    });
}

/** E-maily demo účtů, které už v Neon Auth existují. */
async function existingDemoEmails(): Promise<Set<string> | null> {
  try {
    const emails = DEMO_ACCOUNTS.map((a) => a.email);
    const result = await db().execute<{ email: string }>(
      sql`SELECT lower(email) AS email FROM neon_auth."user" WHERE lower(email) IN (${sql.join(emails, sql`, `)})`,
    );
    return new Set(result.rows.map((r) => r.email));
  } catch (error) {
    console.error("demo účty: nejde přečíst neon_auth.user", error);
    return null;
  }
}

/** Založí chybějící demo účty všech rolí. Odpovědi (a jejich cookies) se zahazují. */
export async function ensureDemoAccounts(request: Request) {
  const secret = process.env.DATABASE_URL;
  if (!secret) return;
  const existing = await existingDemoEmails();
  for (const account of DEMO_ACCOUNTS) {
    if (existing?.has(account.email)) continue;
    const response = await authPost(request, "sign-up/email", {
      email: account.email,
      password: demoPassword(account.email, secret),
      name: account.name,
    });
    // Když účet už existuje (nebo seznam nešel přečíst), Neon Auth vrátí chybu – to nevadí.
    if (!response.ok && existing) console.error("demo účet nevznikl", account.email, response.status, await response.text());
  }
}
