// Demo účty – jeden na každou roli (bez kryptografie, ať jde seznam použít i v prohlížeči).
// Přihlášení: demo jméno (nebo e-mail) a heslo „demo“; tlačítko „Vyzkoušet jako …“ udělá totéž jedním klikem.
// Účty i data vznikají samy při prvním demo přihlášení (lib/demo-auth.ts, lib/demo-data.ts).

export const DEMO_LOGIN_PASSWORD = "demo";

export type DemoAccount = {
  /** Demo jméno pro přihlášení. */
  login: string;
  email: string;
  /** Jméno účtu (podpisy). */
  name: string;
  /** Jak se účet představuje na přihlašovací stránce. */
  label: string;
  role: string;
  /** Jedna věta: co role v demu uvidí. */
  sees: string;
};

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    login: "karel",
    email: "karel@stavebni-denik-demo.cz",
    name: "Karel Vzorný",
    label: "stavbyvedoucí Karel",
    role: "stavbyvedoucí",
    sees: "Rodinný dům se zápisy za poslední dny: zapíše a uzavře den, pozve dozor a stáhne PDF.",
  },
  {
    login: "jana",
    email: "jana@stavebni-denik-demo.cz",
    name: "Ing. Jana Dozorná",
    label: "technický dozor Jana",
    role: "technický dozor stavebníka",
    sees: "Karlův deník jen ke čtení a vlastní záznamy dozoru, které podepisuje svým účtem.",
  },
  {
    login: "lucie",
    email: "lucie@stavebni-denik-demo.cz",
    name: "Lucie Čistá",
    label: "provozní Lucie",
    role: "vedoucí provozovny",
    sees: "Sanitační deník (HACCP) bistra: druhý typ deníku se stejným ovládáním.",
  },
];

/** Dřívější sdílený demo účet; jeho data maže tlačítko „Přegenerovat demo data“. */
export const LEGACY_DEMO_EMAIL = "demo@stavebni-denik-demo.cz";

export function demoAccountByEmail(email: string | null | undefined): DemoAccount | undefined {
  const address = (email ?? "").trim().toLowerCase();
  return DEMO_ACCOUNTS.find((a) => a.email === address);
}

export function isDemoEmail(email: string | null | undefined): boolean {
  const address = (email ?? "").trim().toLowerCase();
  return address === LEGACY_DEMO_EMAIL || DEMO_ACCOUNTS.some((a) => a.email === address);
}
