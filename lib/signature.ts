import { createHash } from "node:crypto";
import type { Worker } from "./diary.ts";

// Prostý elektronický podpis: kdo (účet), kdy a otisk obsahu SHA-256. Otisk se počítá
// z kanonického JSON (seřazené klíče, zaokrouhlené teploty, seřazení pracovníci), takže
// jde kdykoli přepočítat z uložených dat a ověřit, že se podepsaný obsah nezměnil.

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(",")}}`;
  }
  return JSON.stringify(value ?? null);
}

export function contentHash(value: unknown): string {
  return createHash("sha256").update(canonical(value)).digest("hex");
}

const temp = (t: number | null | undefined) => (t == null ? null : Math.round(Number(t) * 10) / 10);

export type SignedRecord = {
  date: string;
  weather: string | null;
  tempAm: number | null;
  tempPm: number | null;
  worksText: string;
  materialsText: string;
  machinesText: string;
  testsText: string;
  incidentsText: string;
};

/** Otisk uzavřeného dne: všechna pole záznamu a pracovníci (fotky jsou v úložišti zvlášť). */
export function recordHash(record: SignedRecord, workers: Worker[]): string {
  return contentHash({
    typ: "den",
    date: record.date,
    weather: record.weather ?? null,
    tempAm: temp(record.tempAm),
    tempPm: temp(record.tempPm),
    worksText: record.worksText,
    materialsText: record.materialsText,
    machinesText: record.machinesText,
    testsText: record.testsText,
    incidentsText: record.incidentsText,
    workers: workers
      .map((w) => ({ profession: w.profession, count: Number(w.count) }))
      .sort((a, b) => a.profession.localeCompare(b.profession, "cs") || a.count - b.count),
  });
}

export function addendumHash(addendum: { date: string; text: string }): string {
  return contentHash({ typ: "dodatek", date: addendum.date, text: addendum.text });
}

export function authorityHash(record: { date: string; role: string; person: string; text: string }): string {
  return contentHash({ typ: "opravnena-osoba", date: record.date, role: record.role, person: record.person, text: record.text });
}

/** Krátký otisk pro zobrazení. */
export const shortHash = (hash: string) => hash.slice(0, 16);
