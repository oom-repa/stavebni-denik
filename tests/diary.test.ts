import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, addMonths, appendText, cleanWorkers, dayStatus, EMPTY_RECORD, monthDays, parseTemp, prefill, today } from "../lib/diary.ts";
import { wrapText } from "../lib/wrap.ts";

test("kalendář: chybějící pracovní den je díra, víkend volno, zápis má svůj stav", () => {
  const records = new Map<string, "open" | "closed">([
    ["2026-12-01", "closed"],
    ["2026-12-02", "open"],
  ]);
  const status = (d: string) => dayStatus(d, records, "2026-12-01", "2026-12-08");
  assert.equal(status("2026-12-01"), "closed");
  assert.equal(status("2026-12-02"), "open");
  assert.equal(status("2026-12-03"), "missing"); // čtvrtek
  assert.equal(status("2026-12-05"), "free"); // sobota
  assert.equal(status("2026-12-09"), "future");
  assert.equal(status("2026-11-30"), "before");
});

test("data: dny v měsíci, posun dne a měsíce, dnešek v Praze", () => {
  assert.equal(monthDays("2026-02").length, 28);
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addMonths("2026-01", -1), "2025-12");
  assert.equal(today(new Date("2026-12-05T23:30:00Z")), "2026-12-06");
});

test("šablona / včerejšek předvyplní pracovníky a práce, počasí nechá", () => {
  const current = { ...EMPTY_RECORD, weather: "déšť" };
  const next = prefill(current, {
    workers: [{ profession: "zedník", count: 3 }],
    worksText: "Zdění 2. NP",
    materialsText: "",
    machinesText: "míchačka",
  });
  assert.equal(next.weather, "déšť");
  assert.deepEqual(next.workers, [{ profession: "zedník", count: 3 }]);
  assert.equal(next.worksText, "Zdění 2. NP");
});

test("vstupy: pracovníci bez prázdných řádků, teplota s čárkou", () => {
  assert.deepEqual(cleanWorkers([{ profession: " tesař ", count: 2 }, { profession: "", count: 1 }, { profession: "x", count: 0 }]), [
    { profession: "tesař", count: 2 },
  ]);
  assert.equal(parseTemp("-3,5"), -3.5);
  assert.equal(parseTemp(""), null);
});

test("diktát se připojí za text", () => {
  assert.equal(appendText("", "betonáž stropu"), "Betonáž stropu");
  assert.equal(appendText("Betonáž stropu", "vibrace"), "Betonáž stropu, vibrace");
  assert.equal(appendText("Hotovo.", "úklid"), "Hotovo. Úklid");
});

test("zalamování textu do PDF", () => {
  assert.deepEqual(wrapText("aa bb cc\ndd", 5, (s) => s.length), ["aa bb", "cc", "dd"]);
});
