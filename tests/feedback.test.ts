import assert from "node:assert/strict";
import { test } from "node:test";
import { buildIssue, formatDuration, normalizeFeedback, QUESTIONS } from "../lib/feedback.ts";

test("prázdné nebo neznámé hlášení se odmítne", () => {
  assert.equal(normalizeFeedback(null), null);
  assert.equal(normalizeFeedback({ kind: "chyba", text: "  " }), null);
  assert.equal(normalizeFeedback({ kind: "spam", text: "ahoj" }), null);
  assert.notEqual(normalizeFeedback({ kind: "otazka", questionId: "x", thumbsUp: false }), null);
});

test("z kontextu projdou jen povolené klíče – nic z deníku", () => {
  const f = normalizeFeedback({
    kind: "dojem",
    text: "Pěkné",
    recordId: "nejde-o-uuid",
    context: { page: "/stavby/x", browser: "Firefox", worksText: "Betonáž stropu nad 1. NP" },
  })!;
  assert.deepEqual(f.context, { page: "/stavby/x", browser: "Firefox" });
  assert.equal(f.recordId, null);
  const { body } = buildIssue(f, { userEmail: null, userRole: "nepřihlášený", od: null });
  assert.doesNotMatch(body, /Betonáž/);
});

test("odpověď po uzavření dne nese hodnocení, dobu zápisu a štítek z odkazu", () => {
  const f = normalizeFeedback({
    kind: "otazka",
    questionId: QUESTIONS.closeDay.id,
    question: QUESTIONS.closeDay.text,
    thumbsUp: false,
    text: "Chyběla mi šablona pro betonáž",
    who: "Pavel",
    recordId: "6f1c1e1a-1111-4222-8333-444455556666",
    context: { page: "/stavby/a/den/2026-12-09?uzavreno=1" },
  })!;
  assert.equal(f.recordId, "6f1c1e1a-1111-4222-8333-444455556666");
  const { title, body } = buildIssue(f, { userEmail: "demo@stavebni-denik-demo.cz", userRole: "demo účet", od: "pavel", entrySeconds: 142 });
  assert.match(title, /^\[stavebni-denik\] Odpověď na otázku: 👎 Jak dlouho zápis trval/);
  assert.match(body, /\| Doba zápisu \(měřená\) \| 2 min 22 s \(slib: 2 min\) \|/);
  assert.match(body, /\| Odkaz \?od= \| pavel \|/);
  assert.match(body, /\| Kdo \(vyplnil\) \| Pavel \|/);
});

test("doba zápisu čitelně", () => {
  assert.equal(formatDuration(45), "45 s");
  assert.equal(formatDuration(102), "1 min 42 s");
  assert.equal(formatDuration(3720), "1 h 2 min");
});
