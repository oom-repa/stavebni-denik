import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_EMAIL, resolveDemoLogin } from "../lib/demo-account.ts";

test("demo / demo se přeloží na demo účet", () => {
  assert.deepEqual(resolveDemoLogin("demo", "demo", "smyslene-heslo"), { email: DEMO_EMAIL, password: "smyslene-heslo" });
  assert.deepEqual(resolveDemoLogin(" Demo ", "demo", "smyslene-heslo"), { email: DEMO_EMAIL, password: "smyslene-heslo" });
});

test("ostatní přihlášení i chybějící heslo demo účtu projdou beze změny", () => {
  assert.deepEqual(resolveDemoLogin("jan@firma.cz", "heslo123", "x"), { email: "jan@firma.cz", password: "heslo123" });
  assert.deepEqual(resolveDemoLogin("demo", "spatne", "x"), { email: "demo", password: "spatne" });
  assert.deepEqual(resolveDemoLogin("demo", "demo", undefined), { email: "demo", password: "demo" });
  assert.deepEqual(resolveDemoLogin("demo", "demo", ""), { email: "demo", password: "demo" });
});
