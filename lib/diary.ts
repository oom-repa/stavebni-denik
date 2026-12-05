// Čistá logika deníku bez závislostí (testuje se přes node --test).

export const WEATHER = ["jasno", "polojasno", "zataženo", "déšť", "sníh", "vítr"] as const;

export const PROFESSIONS = [
  "zedník",
  "tesař",
  "železář",
  "betonář",
  "elektrikář",
  "instalatér",
  "klempíř",
  "pokrývač",
  "obkladač",
  "malíř",
  "strojník",
  "řidič",
  "pomocný dělník",
];

export const AUTHORITY_ROLES = [
  "technický dozor stavebníka",
  "autorský dozor",
  "koordinátor BOZP",
  "stavební úřad",
] as const;

export type Worker = { profession: string; count: number };

/** Obsah denního záznamu, jak ho edituje formulář (a ukládá koncept v prohlížeči). */
export type RecordData = {
  weather: string;
  tempAm: string;
  tempPm: string;
  workers: Worker[];
  worksText: string;
  materialsText: string;
  machinesText: string;
  testsText: string;
  incidentsText: string;
};

/** Šablona: typické profese a opakující se práce. */
export type TemplatePayload = Pick<RecordData, "workers" | "worksText" | "materialsText" | "machinesText">;

export const EMPTY_RECORD: RecordData = {
  weather: "",
  tempAm: "",
  tempPm: "",
  workers: [],
  worksText: "",
  materialsText: "",
  machinesText: "",
  testsText: "",
  incidentsText: "",
};

/** Předvyplní záznam ze šablony nebo z minulého dne; počasí, zkoušky a mimořádné události zůstanou. */
export function prefill(current: RecordData, source: TemplatePayload): RecordData {
  return {
    ...current,
    workers: source.workers.map((w) => ({ ...w })),
    worksText: source.worksText,
    materialsText: source.materialsText,
    machinesText: source.machinesText,
  };
}

/** Řádky pracovníků bez prázdných a nulových. */
export function cleanWorkers(workers: Worker[]): Worker[] {
  return workers
    .map((w) => ({ profession: w.profession.trim(), count: Math.round(Number(w.count)) }))
    .filter((w) => w.profession && w.count > 0);
}

export function parseTemp(value: string): number | null {
  const n = Number(value.replace(",", "."));
  return value.trim() === "" || Number.isNaN(n) ? null : n;
}

// --- Data jako řetězce YYYY-MM-DD (bez časových pásem) ---

/** Dnešní datum v Praze. */
export function today(now = new Date()): string {
  return now.toLocaleDateString("sv-SE", { timeZone: "Europe/Prague" });
}

export function isDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function isWorkday(date: string): boolean {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return day !== 0 && day !== 6;
}

export function formatDate(date: string): string {
  const [y, m, d] = date.split("-");
  return `${Number(d)}. ${Number(m)}. ${y}`;
}

export function weekdayName(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("cs-CZ", { weekday: "long", timeZone: "UTC" });
}

export function monthName(month: string): string {
  return new Date(`${month}-15T12:00:00Z`).toLocaleDateString("cs-CZ", { month: "long", year: "numeric", timeZone: "UTC" });
}

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

export function monthDays(month: string): string[] {
  const days: string[] = [];
  for (let d = `${month}-01`; d.startsWith(month); d = addDays(d, 1)) days.push(d);
  return days;
}

export type DayStatus = "closed" | "open" | "missing" | "free" | "future" | "before";

/**
 * Stav dne v kalendáři: zapsaný (otevřený / uzavřený), chybějící pracovní den (díra!),
 * volný víkend bez zápisu, budoucnost nebo den před převzetím staveniště.
 */
export function dayStatus(
  date: string,
  records: Map<string, "open" | "closed">,
  start: string,
  todayDate: string,
): DayStatus {
  const status = records.get(date);
  if (status) return status;
  if (date > todayDate) return "future";
  if (date < start) return "before";
  return isWorkday(date) ? "missing" : "free";
}

export const STATUS_LABEL: Record<DayStatus, string> = {
  closed: "uzavřeno",
  open: "zapsáno",
  missing: "chybí",
  free: "volno",
  future: "",
  before: "",
};

/** Připojí nadiktovaný text za stávající: za konec věty s velkým písmenem, jinak za čárku. */
export function appendText(current: string, text: string) {
  const trimmed = current.trimEnd();
  const capitalized = text.charAt(0).toUpperCase() + text.slice(1);
  if (!trimmed) return capitalized;
  return /[.!?]$/.test(trimmed) ? `${trimmed} ${capitalized}` : `${trimmed}, ${text}`;
}
