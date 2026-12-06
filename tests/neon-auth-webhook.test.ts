import assert from "node:assert/strict";
import crypto from "node:crypto";
import { test } from "node:test";
import { signingInput, verifySignature } from "../lib/neon-auth-webhook.ts";

const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
const headerB64 = Buffer.from(JSON.stringify({ alg: "EdDSA", typ: "JWS", kid: "k1" })).toString("base64url");
const body = '{"event_type":"user.before_create","user":{"email":"jan@firma.cz"}}';
const timestamp = "1740312000000";

function sign(raw: string, ts: string): string {
  const sig = crypto.sign(null, Buffer.from(signingInput(headerB64, ts, raw)), privateKey);
  return `${headerB64}..${sig.toString("base64url")}`;
}

test("signing input = header . base64url(timestamp . base64url(tělo))", () => {
  const inner = `${timestamp}.${Buffer.from(body).toString("base64url")}`;
  assert.equal(signingInput(headerB64, timestamp, body), `${headerB64}.${Buffer.from(inner).toString("base64url")}`);
});

test("platný podpis projde, změněné tělo, timestamp nebo klíč ne", () => {
  const signature = sign(body, timestamp);
  assert.equal(verifySignature(body, signature, timestamp, publicKey), true);
  assert.equal(verifySignature(body.replace("jan", "eva"), signature, timestamp, publicKey), false);
  assert.equal(verifySignature(body, signature, "1740312000001", publicKey), false);
  const other = crypto.generateKeyPairSync("ed25519").publicKey;
  assert.equal(verifySignature(body, signature, timestamp, other), false);
});

test("podpis, který není detached JWS, neprojde", () => {
  const [h, , s] = sign(body, timestamp).split(".");
  assert.equal(verifySignature(body, `${h}.xx.${s}`, timestamp, publicKey), false);
  assert.equal(verifySignature(body, "nesmysl", timestamp, publicKey), false);
});
