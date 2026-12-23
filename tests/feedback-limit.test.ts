import assert from "node:assert/strict";
import test from "node:test";
import { clientIp, feedbackLimits, limitMessage } from "../lib/feedback-limit.ts";

const limits = { perWindow: 5, perDay: 200 };

test("pět odeslání projde, šesté z jedné adresy nebo účtu ne", () => {
  assert.equal(limitMessage({ ip: 4, user: 0, day: 4 }, limits), null);
  assert.match(limitMessage({ ip: 5, user: 0, day: 5 }, limits)!, /za chvíli/);
  assert.match(limitMessage({ ip: 0, user: 5, day: 5 }, limits)!, /za chvíli/);
});

test("denní strop platí pro celou appku", () => {
  assert.match(limitMessage({ ip: 0, user: 0, day: 200 }, limits)!, /zítra/);
});

test("limity jdou změnit přes env, nesmysl se ignoruje", () => {
  assert.deepEqual(feedbackLimits({ FEEDBACK_LIMIT: "2", FEEDBACK_DAILY_LIMIT_TOTAL: "x" }), { perWindow: 2, perDay: 200 });
});

test("podvržená adresa v x-forwarded-for limit neobejde", () => {
  assert.equal(clientIp(new Headers({ "x-forwarded-for": "6.6.6.6, 1.2.3.4" }), {}), "1.2.3.4");
  assert.equal(clientIp(new Headers({ "x-forwarded-for": "6.6.6.6", "x-real-ip": "1.2.3.4" }), { VERCEL: "1" }), "1.2.3.4");
});
