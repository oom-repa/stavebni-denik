import { createHash } from "node:crypto";
import { createNeonAuth } from "@neon/auth/next/server";
import { connection } from "next/server";

// Tajemství pro cookies odvozujeme z DATABASE_URL, ať není potřeba další secret.
// Kdo zná DATABASE_URL, má stejně přístup ke všemu.
export function cookieSecret() {
  return createHash("sha256").update(`${process.env.DATABASE_URL}:cookie`).digest("base64");
}

let instance: ReturnType<typeof createNeonAuth> | undefined;

export function auth() {
  instance ??= createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookies: { secret: cookieSecret() },
  });
  return instance;
}

/** Přihlášený uživatel, nebo null. */
export async function currentUser() {
  await connection(); // stránky se sezením se vždy renderují na požádání
  const { data } = await auth().getSession();
  return data?.user ?? null;
}

/** Přihlášený uživatel; jinak vyhodí chybu (pro server actions a API). */
export async function requireUser() {
  const user = await currentUser();
  if (!user) throw new Error("Nepřihlášený uživatel");
  return user;
}
