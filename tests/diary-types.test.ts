import assert from "node:assert/strict";
import { test } from "node:test";
import { DIARY_TYPES, diaryType, isDiaryType, tempsSummary } from "../lib/diary-types.ts";
import { PROJECT_FIELDS } from "../lib/project-fields.ts";

test("typy deníku: neznámý typ je stavební, každý typ má všech pět textových polí", () => {
  assert.equal(diaryType("neexistuje").id, "stavebni");
  assert.equal(diaryType(null).id, "stavebni");
  assert.ok(isDiaryType("sanitacni"));
  assert.ok(!isDiaryType("kniha-jizd"));
  for (const type of Object.values(DIARY_TYPES)) {
    assert.deepEqual(type.texts.map((t) => t.key).sort(), ["incidentsText", "machinesText", "materialsText", "testsText", "worksText"]);
    assert.ok(type.projectFields.some((f) => f.key === "name"), `${type.id} má název`);
    const known = new Set<string>(PROJECT_FIELDS.map((f) => f.key));
    for (const f of type.projectFields) assert.ok(known.has(f.key), `${type.id}: ${f.key} je sloupec projects`);
  }
});

test("typy deníku: souhrn teplot podle typu", () => {
  assert.equal(tempsSummary(diaryType("sanitacni"), "3,5", "-19"), "lednice 3,5 °C, mrazák -19 °C");
  assert.equal(tempsSummary(diaryType("stavebni"), "", "4"), "teplota ráno – °C, odpoledne 4 °C");
});
