import crypto from "node:crypto";

/**
 * Ověření webhooku Neon Auth (Managed Better Auth): EdDSA (Ed25519) detached JWS,
 * veřejný klíč z `<NEON_AUTH_BASE_URL>/.well-known/jwks.json`.
 * Dokumentace: https://neon.com/docs/auth/guides/webhooks#signature-verification
 */

const MAX_AGE_MS = 5 * 60 * 1000;
const JWKS_REFRESH_MS = 60 * 1000;

/** Signing input podle dokumentace: `header.base64url(timestamp + "." + base64url(rawBody))`. */
export function signingInput(headerB64: string, timestamp: string, rawBody: string): string {
  const payloadB64 = Buffer.from(rawBody, "utf8").toString("base64url");
  return `${headerB64}.${Buffer.from(`${timestamp}.${payloadB64}`, "utf8").toString("base64url")}`;
}

/** Ověří podpis `header..signature` vůči tělu a timestampu daným veřejným klíčem. */
export function verifySignature(
  rawBody: string,
  signature: string,
  timestamp: string,
  publicKey: crypto.KeyObject,
): boolean {
  const [headerB64, emptyPayload, signatureB64, ...rest] = signature.split(".");
  if (!headerB64 || emptyPayload !== "" || !signatureB64 || rest.length > 0) return false;
  return crypto.verify(
    null,
    Buffer.from(signingInput(headerB64, timestamp, rawBody)),
    publicKey,
    Buffer.from(signatureB64, "base64url"),
  );
}

// JWKS cache v paměti; při neznámém kid se obnoví nejvýš jednou za minutu.
let jwksCache: { keys: crypto.JsonWebKey[]; fetchedAt: number } | null = null;

async function findKey(kid: string): Promise<crypto.KeyObject> {
  const find = () => jwksCache?.keys.find((key) => key.kid === kid);
  if (!find() && (!jwksCache || Date.now() - jwksCache.fetchedAt > JWKS_REFRESH_MS)) {
    const baseUrl = process.env.NEON_AUTH_BASE_URL;
    if (!baseUrl) throw new Error("Chybí NEON_AUTH_BASE_URL");
    const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/.well-known/jwks.json`, { cache: "no-store" });
    if (!res.ok) throw new Error(`JWKS: HTTP ${res.status}`);
    const jwks = (await res.json()) as { keys?: crypto.JsonWebKey[] };
    jwksCache = { keys: jwks.keys ?? [], fetchedAt: Date.now() };
  }
  const jwk = find();
  if (!jwk) throw new Error(`Klíč ${kid} není v JWKS`);
  return crypto.createPublicKey({ key: jwk, format: "jwk" });
}

export type NeonAuthWebhookEvent = {
  event_id?: string;
  event_type?: string;
  user?: { email?: string };
};

/** Ověří podpis a stáří (max 5 min) a vrátí rozparsovaný payload; jinak vyhodí chybu. */
export async function verifyWebhook(rawBody: string, headers: Headers): Promise<NeonAuthWebhookEvent> {
  const signature = headers.get("neon-better-auth-signature");
  const kid = headers.get("neon-better-auth-signature-kid");
  const timestamp = headers.get("neon-better-auth-timestamp");
  if (!signature || !kid || !timestamp) throw new Error("Chybí hlavičky Neon-Better-Auth-*");

  const ageMs = Date.now() - Number(timestamp);
  if (!Number.isFinite(ageMs) || Math.abs(ageMs) > MAX_AGE_MS) throw new Error("Neplatné stáří webhooku");

  if (!verifySignature(rawBody, signature, timestamp, await findKey(kid))) {
    throw new Error("Neplatný podpis webhooku");
  }
  return JSON.parse(rawBody) as NeonAuthWebhookEvent;
}
