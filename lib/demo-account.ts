import { createHash } from "node:crypto";
import { DEMO_ACCOUNTS, DEMO_LOGIN_PASSWORD, type DemoAccount } from "./demo-accounts.ts";

/**
 * Přihlášení do dema: demo jméno („karel“, „jana“, „lucie“; „demo“ = Karel) nebo e-mail demo účtu
 * a heslo „demo“. Neon Auth chce heslo aspoň 8 znaků, proto server dvojici přeloží na skutečné
 * heslo účtu odvozené z tajemství serveru (DATABASE_URL) – stejné na produkci i preview, v kódu
 * není a nikdo ho nemusí nastavovat.
 */
export function demoPassword(email: string, secret: string): string {
  return `Demo-${createHash("sha256").update(`${secret}:demo-account:${email}`).digest("base64url").slice(0, 24)}`;
}

export function findDemoAccount(login: string): DemoAccount | undefined {
  const value = login.trim().toLowerCase();
  if (value === "demo") return DEMO_ACCOUNTS[0];
  return DEMO_ACCOUNTS.find((a) => a.login === value || a.email === value);
}

/** Demo jméno + „demo“ → účet, e-mail a skutečné heslo; jinak (nebo bez tajemství) null. */
export function resolveDemoLogin(login: string, password: string, secret: string | undefined) {
  const account = findDemoAccount(login);
  if (!secret || !account || password !== DEMO_LOGIN_PASSWORD) return null;
  return { account, email: account.email, password: demoPassword(account.email, secret) };
}
