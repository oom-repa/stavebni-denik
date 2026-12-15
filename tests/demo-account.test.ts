import assert from "node:assert/strict";
import { test } from "node:test";
import { demoPassword, resolveDemoLogin } from "../lib/demo-account.ts";
import { DEMO_ACCOUNTS, demoAccountByEmail, isDemoEmail, LEGACY_DEMO_EMAIL } from "../lib/demo-accounts.ts";

test("demo jméno + demo se přeloží na demo účet dané role", () => {
  const karel = resolveDemoLogin("karel", "demo", "tajemstvi");
  assert.equal(karel?.email, "karel@stavebni-denik-demo.cz");
  assert.equal(karel?.password, demoPassword("karel@stavebni-denik-demo.cz", "tajemstvi"));
  assert.ok(karel!.password.length >= 8);
  assert.equal(resolveDemoLogin(" Demo ", "demo", "tajemstvi")?.account.login, "karel");
  assert.equal(resolveDemoLogin("JANA", "demo", "tajemstvi")?.account.role, "technický dozor stavebníka");
  assert.equal(resolveDemoLogin("lucie@stavebni-denik-demo.cz", "demo", "tajemstvi")?.account.login, "lucie");
});

test("každá role má vlastní účet a heslo; jiné heslo nebo chybějící tajemství demo nepustí", () => {
  assert.equal(new Set(DEMO_ACCOUNTS.map((a) => a.email)).size, DEMO_ACCOUNTS.length);
  assert.notEqual(demoPassword(DEMO_ACCOUNTS[0].email, "x"), demoPassword(DEMO_ACCOUNTS[1].email, "x"));
  assert.equal(resolveDemoLogin("karel", "spatne", "x"), null);
  assert.equal(resolveDemoLogin("karel", "demo", undefined), null);
  assert.equal(resolveDemoLogin("jan@firma.cz", "demo", "x"), null);
});

test("demo e-maily se poznají bez ohledu na velikost písmen", () => {
  assert.equal(demoAccountByEmail("Jana@Stavebni-Denik-Demo.cz")?.login, "jana");
  assert.ok(isDemoEmail(LEGACY_DEMO_EMAIL));
  assert.ok(!isDemoEmail("jan@firma.cz"));
});
