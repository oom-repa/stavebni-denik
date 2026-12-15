// Typy deníků: pole denního záznamu, identifikačního listu i PDF řídí definice typu.
// Všechny typy ukládají do stejných sloupců (texty, teploty, pracovníci), liší se popisky a tím,
// co se zobrazuje. Nový typ deníku = nová položka v DIARY_TYPES, bez změny databáze.

import { AUTHORITY_ROLES, PROFESSIONS } from "./diary.ts";
import { PROJECT_FIELDS, type ProjectFieldKey } from "./project-fields.ts";

export type TextFieldKey = "worksText" | "materialsText" | "machinesText" | "testsText" | "incidentsText";

export type DiaryType = {
  id: string;
  /** Název typu deníku (výběr při zakládání, přehledy). */
  name: string;
  /** Jedna věta, k čemu typ slouží. */
  description: string;
  /** Titulek PDF. */
  pdfTitle: string;
  /** Jak se jmenuje sledovaný objekt: stavba, provozovna… */
  unit: { one: string; new: string; identification: string };
  /** Role toho, kdo deník vede (podpis uzavřeného dne). */
  ownerRole: string;
  projectFields: { key: ProjectFieldKey; label: string; type: "text" | "date" }[];
  weather: boolean;
  temps: { am: string; pm: string; summary: string } | null;
  workers: { title: string; suggestions: string[] };
  texts: { key: TextFieldKey; label: string; placeholder: string }[];
  /** Oprávněné osoby, které do deníku zapisují vlastní záznamy. */
  authorityRoles: readonly string[];
};

const stavebni: DiaryType = {
  id: "stavebni",
  name: "Stavební deník",
  description: "Pro stavbyvedoucí: denní zápis ze stavby podle stavebního zákona a vyhlášky 131/2024 Sb.",
  pdfTitle: "STAVEBNÍ DENÍK",
  unit: { one: "stavba", new: "Nová stavba", identification: "Identifikační list stavby" },
  ownerRole: "stavbyvedoucí",
  projectFields: PROJECT_FIELDS.map((f) => ({ ...f })),
  weather: true,
  temps: { am: "Teplota ráno (°C)", pm: "Odpoledne (°C)", summary: "teplota ráno {am} °C, odpoledne {pm} °C" },
  workers: { title: "Pracovníci", suggestions: PROFESSIONS },
  texts: [
    { key: "worksText", label: "Provedené práce", placeholder: "Co se dnes udělalo…" },
    { key: "materialsText", label: "Dodávky materiálu", placeholder: "Např. beton C25/30 – 8 m³" },
    { key: "machinesText", label: "Stroje a mechanizace", placeholder: "Např. autojeřáb, bagr" },
    { key: "testsText", label: "Zkoušky a kontroly", placeholder: "Např. tlaková zkouška vody" },
    { key: "incidentsText", label: "Mimořádné události", placeholder: "Úrazy, škody, přerušení prací…" },
  ],
  authorityRoles: AUTHORITY_ROLES,
};

const sanitacni: DiaryType = {
  id: "sanitacni",
  name: "Sanitační deník (HACCP)",
  description: "Pro kuchyně, bistra a jídelny: denní záznam sanitace, příjmu zboží, teplot a kritických bodů.",
  pdfTitle: "SANITAČNÍ DENÍK (HACCP)",
  unit: { one: "provozovna", new: "Nová provozovna", identification: "Identifikační údaje provozovny" },
  ownerRole: "vedoucí provozovny",
  projectFields: [
    { key: "name", label: "Název provozovny", type: "text" },
    { key: "location", label: "Adresa provozovny", type: "text" },
    { key: "investor", label: "Provozovatel (firma, IČO)", type: "text" },
    { key: "siteManager", label: "Odpovědná osoba (vedoucí provozovny)", type: "text" },
    { key: "supervisor", label: "Externí kontrola HACCP", type: "text" },
    { key: "permitNumber", label: "Číslo provozovny / registrace u KHS", type: "text" },
    { key: "permitDate", label: "HACCP plán platný od", type: "date" },
    { key: "handoverDate", label: "Deník veden od", type: "date" },
  ],
  weather: false,
  temps: { am: "Lednice (°C)", pm: "Mrazák (°C)", summary: "lednice {am} °C, mrazák {pm} °C" },
  workers: { title: "Personál na směně", suggestions: ["kuchař", "pomocná síla", "obsluha", "vedoucí směny", "úklid"] },
  texts: [
    { key: "worksText", label: "Sanitace a úklid", placeholder: "Co se čistilo a dezinfikovalo, čím a kdo…" },
    { key: "materialsText", label: "Příjem zboží", placeholder: "Dodavatel, zboží, teplota při příjmu, šarže" },
    { key: "machinesText", label: "Tepelná úprava a zchlazování", placeholder: "Teplota jádra, zchlazení pokrmů…" },
    { key: "testsText", label: "Kontroly kritických bodů (CCP)", placeholder: "Např. CCP1 tepelná úprava – vyhovuje" },
    { key: "incidentsText", label: "Nápravná opatření a mimořádnosti", placeholder: "Vyřazené zboží, poruchy chlazení…" },
  ],
  authorityRoles: ["externí kontrola HACCP", "hygienik (KHS)", "provozovatel"],
};

export const DIARY_TYPES: Record<string, DiaryType> = { stavebni, sanitacni };
export const DEFAULT_DIARY_TYPE = "stavebni";

/** Definice typu deníku; neznámý typ = stavební deník. */
export function diaryType(id: string | null | undefined): DiaryType {
  return DIARY_TYPES[id ?? ""] ?? stavebni;
}

export function isDiaryType(id: string): boolean {
  return id in DIARY_TYPES;
}

/** Souhrn teplot pro přehled a PDF podle typu deníku. */
export function tempsSummary(type: DiaryType, am: string, pm: string): string {
  return type.temps ? type.temps.summary.replace("{am}", am || "–").replace("{pm}", pm || "–") : "";
}
