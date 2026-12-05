// Pole identifikačního listu stavby (vyhláška 131/2024 Sb., příloha 12) – formulář i PDF.
export const PROJECT_FIELDS = [
  { key: "name", label: "Název stavby", type: "text" },
  { key: "location", label: "Místo stavby", type: "text" },
  { key: "investor", label: "Stavebník", type: "text" },
  { key: "contractor", label: "Zhotovitel", type: "text" },
  { key: "siteManager", label: "Stavbyvedoucí", type: "text" },
  { key: "designer", label: "Projektant", type: "text" },
  { key: "supervisor", label: "Technický dozor stavebníka", type: "text" },
  { key: "authorSupervisor", label: "Autorský dozor", type: "text" },
  { key: "safetyCoordinator", label: "Koordinátor BOZP", type: "text" },
  { key: "permitNumber", label: "Číslo povolení stavby", type: "text" },
  { key: "permitDate", label: "Datum povolení", type: "date" },
  { key: "handoverDate", label: "Datum převzetí staveniště", type: "date" },
] as const;

export type ProjectFieldKey = (typeof PROJECT_FIELDS)[number]["key"];
