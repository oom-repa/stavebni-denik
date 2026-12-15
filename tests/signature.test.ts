import assert from "node:assert/strict";
import { test } from "node:test";
import { authorityHash, contentHash, recordHash } from "../lib/signature.ts";

const record = {
  date: "2026-12-14",
  weather: "jasno",
  tempAm: 2,
  tempPm: 5.04,
  worksText: "Betonáž",
  materialsText: "",
  machinesText: "",
  testsText: "",
  incidentsText: "",
};

test("podpis: otisk nezávisí na pořadí klíčů, pracovníků ani na zaokrouhlení teploty z databáze", () => {
  assert.equal(contentHash({ a: 1, b: 2 }), contentHash({ b: 2, a: 1 }));
  const a = recordHash(record, [
    { profession: "zedník", count: 3 },
    { profession: "tesař", count: 2 },
  ]);
  const b = recordHash({ ...record, tempPm: 5 }, [
    { profession: "tesař", count: 2 },
    { profession: "zedník", count: 3 },
  ]);
  assert.equal(a, b);
  assert.match(a, /^[0-9a-f]{64}$/);
});

test("podpis: změna obsahu změní otisk", () => {
  const base = recordHash(record, []);
  assert.notEqual(base, recordHash({ ...record, worksText: "Betonáž stropu" }, []));
  assert.notEqual(base, recordHash(record, [{ profession: "zedník", count: 1 }]));
  const authority = { date: "2026-12-14", role: "technický dozor stavebníka", person: "Jana", text: "Souhlasím." };
  assert.notEqual(authorityHash(authority), authorityHash({ ...authority, text: "Nesouhlasím." }));
});
