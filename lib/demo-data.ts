import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { DEMO_ACCOUNTS, demoAccountByEmail, LEGACY_DEMO_EMAIL } from "@/lib/demo-accounts";
import { addDays, today, type Worker } from "@/lib/diary";
import { diaryType } from "@/lib/diary-types";
import {
  authorityRecords,
  dailyRecords,
  projectInvites,
  projectMembers,
  projects,
  recordAddenda,
  recordWorkers,
  signatures,
  templates,
} from "@/lib/schema";
import { addendumHash, authorityHash, recordHash } from "@/lib/signature";

// Ukázková data, vždy s daty relativně k dnešku (demo nikdy nevypadá zastarale) a bez testovacích zbytků.
// - Demo účty (lib/demo-accounts.ts) sdílejí jednu sadu: Karlova stavba s Janou jako technickým dozorem
//   a Luciin sanitační deník bistra. ensureDemoSet() ji doplní, reset: true ji smaže a nahraje znovu.
// - Ostatní uživatelé bez deníku dostanou po přihlášení vlastní ukázkovou stavbu (ensureSampleProject).

type Tx = Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0];
type Person = { id: string; name: string; role: string };

type DaySeed = {
  offset: number;
  closed: boolean;
  weather: string | null;
  tempAm: number;
  tempPm: number;
  workers: Worker[];
  worksText: string;
  materialsText?: string;
  machinesText?: string;
  testsText?: string;
  incidentsText?: string;
};

const CONSTRUCTION_DAYS: DaySeed[] = [
  {
    offset: -4,
    closed: true,
    weather: "zataženo",
    tempAm: 2,
    tempPm: 5,
    workers: [
      { profession: "tesař", count: 3 },
      { profession: "železář", count: 2 },
      { profession: "pomocný dělník", count: 1 },
    ],
    worksText: "Bednění stropní desky nad 1. NP, osazení výztuže – spodní vrstva.",
    materialsText: "Betonářská výztuž B500B – 2,4 t",
    machinesText: "Autojeřáb 30 t",
  },
  {
    offset: -3,
    closed: true,
    weather: "polojasno",
    tempAm: 0,
    tempPm: 4,
    workers: [
      { profession: "tesař", count: 3 },
      { profession: "železář", count: 2 },
      { profession: "pomocný dělník", count: 1 },
    ],
    worksText: "Dokončení výztuže stropní desky, prostupy pro TZB.",
    machinesText: "Autojeřáb 30 t",
    testsText: "Převzetí výztuže TDS před betonáží – bez závad.",
  },
  {
    offset: -2,
    closed: true,
    weather: "jasno",
    tempAm: -2,
    tempPm: 3,
    workers: [
      { profession: "betonář", count: 4 },
      { profession: "pomocný dělník", count: 2 },
    ],
    worksText: "Betonáž stropní desky nad 1. NP, vibrace, ošetřování betonu.",
    materialsText: "Beton C25/30 XC1 – 18 m³",
    machinesText: "Autočerpadlo, ponorné vibrátory",
    testsText: "Odběr 3 zkušebních krychlí.",
  },
  {
    offset: -1,
    closed: false,
    weather: "déšť",
    tempAm: 3,
    tempPm: 6,
    workers: [
      { profession: "zedník", count: 3 },
      { profession: "pomocný dělník", count: 2 },
    ],
    worksText: "Ošetřování betonu (zakrytí fólií), příprava zdiva 2. NP – rozměření.",
    materialsText: "Cihelné bloky 30 cm – 4 palety",
    incidentsText: "Práce na stropě přerušeny 13–15 h kvůli dešti.",
  },
];

const SANITATION_DAYS: DaySeed[] = [
  {
    offset: -4,
    closed: true,
    weather: null,
    tempAm: 3.5,
    tempPm: -19,
    workers: [
      { profession: "kuchař", count: 2 },
      { profession: "obsluha", count: 2 },
    ],
    worksText: "Denní sanitace kuchyně a výdeje, dezinfekce pracovních ploch a prkének (Savo 1 : 50).",
    materialsText: "Mléčné výrobky, dodavatel Mlékárna Příklad – 4 °C při příjmu, šarže 1204.",
    machinesText: "Svíčková – teplota jádra 78 °C; zchlazení omáčky na 8 °C za 80 min.",
    testsText: "CCP1 tepelná úprava – vyhovuje. CCP2 zchlazení – vyhovuje.",
  },
  {
    offset: -3,
    closed: true,
    weather: null,
    tempAm: 4,
    tempPm: -18.5,
    workers: [
      { profession: "kuchař", count: 2 },
      { profession: "pomocná síla", count: 1 },
      { profession: "obsluha", count: 2 },
    ],
    worksText: "Denní sanitace, týdenní čištění digestoře a odpadů.",
    materialsText: "Maso a uzeniny, dodavatel Řeznictví Vzor – 3 °C při příjmu.",
    machinesText: "Kuřecí stehna – teplota jádra 82 °C.",
    testsText: "CCP1 tepelná úprava – vyhovuje.",
    incidentsText: "Vyřazeno 2 kg zeleniny po datu spotřeby.",
  },
  {
    offset: -2,
    closed: true,
    weather: null,
    tempAm: 3.8,
    tempPm: -19.2,
    workers: [
      { profession: "kuchař", count: 2 },
      { profession: "obsluha", count: 1 },
    ],
    worksText: "Denní sanitace kuchyně, dezinfekce chladicích boxů.",
    machinesText: "Guláš – teplota jádra 85 °C; zchlazení na 9 °C za 85 min.",
    testsText: "CCP1 a CCP2 – vyhovuje.",
  },
  {
    offset: -1,
    closed: false,
    weather: null,
    tempAm: 6.5,
    tempPm: -18,
    workers: [
      { profession: "kuchař", count: 2 },
      { profession: "obsluha", count: 2 },
    ],
    worksText: "Denní sanitace, úklid skladu suchých surovin.",
    materialsText: "Zelenina, dodavatel Zelenina Ukázka – bez výhrad.",
    incidentsText: "Lednice č. 2 ráno 6,5 °C – přesunuto zboží do lednice č. 1, objednán servis.",
  },
];

const closedAt = (date: string) => new Date(`${date}T15:30:00Z`);

/** Vloží dny deníku; uzavřené podepíše vlastník (stejný otisk, jaký počítá appka). */
async function seedDays(tx: Tx, projectId: string, days: DaySeed[], owner: Person) {
  for (const day of days) {
    const date = addDays(today(), day.offset);
    const values = {
      weather: day.weather,
      tempAm: day.tempAm,
      tempPm: day.tempPm,
      worksText: day.worksText,
      materialsText: day.materialsText ?? "",
      machinesText: day.machinesText ?? "",
      testsText: day.testsText ?? "",
      incidentsText: day.incidentsText ?? "",
    };
    const [record] = await tx
      .insert(dailyRecords)
      .values({
        projectId,
        date,
        ...values,
        status: day.closed ? "closed" : "open",
        closedAt: day.closed ? closedAt(date) : null,
        entrySeconds: day.closed ? 100 + ((day.offset * -37) % 60) : null,
      })
      .returning();
    await tx.insert(recordWorkers).values(day.workers.map((w) => ({ ...w, recordId: record.id })));
    if (day.closed) {
      await tx.insert(signatures).values({
        projectId,
        subject: "den",
        subjectId: record.id,
        userId: owner.id,
        signerName: owner.name,
        signerRole: owner.role,
        contentHash: recordHash({ date, ...values }, day.workers),
        signedAt: closedAt(date),
      });
    }
  }
}

async function seedAuthority(
  tx: Tx,
  projectId: string,
  entry: { offset: number; role: string; person: string; text: string },
  signer: Person,
) {
  const date = addDays(today(), entry.offset);
  const [row] = await tx
    .insert(authorityRecords)
    .values({ projectId, date, role: entry.role, person: entry.person, text: entry.text, userId: signer.id })
    .returning();
  await tx.insert(signatures).values({
    projectId,
    subject: "opravnena-osoba",
    subjectId: row.id,
    userId: signer.id,
    signerName: signer.name,
    signerRole: signer.role,
    contentHash: authorityHash({ date, role: entry.role, person: entry.person, text: entry.text }),
    signedAt: new Date(`${date}T14:00:00Z`),
  });
}

/** Stavba „Rodinný dům Lipová“; s `supervisor` je technický dozor pozvaný a zapisuje sám. */
async function seedConstruction(tx: Tx, owner: Person, supervisor: Person | null, suffix = "") {
  const [project] = await tx
    .insert(projects)
    .values({
      userId: owner.id,
      diaryType: "stavebni",
      name: `Rodinný dům Lipová${suffix}`,
      location: "Lipová 12, Horní Ukázkov, parc. č. 123/4",
      investor: "Eva Ukázková, Lipová 10, Horní Ukázkov",
      contractor: "Stavby Příklad s.r.o., IČO 00000000",
      siteManager: owner.name,
      designer: "Ing. arch. Eva Návrhová",
      supervisor: supervisor?.name ?? "Ing. Jana Dozorná",
      authorSupervisor: "Ing. arch. Eva Návrhová",
      safetyCoordinator: "Bc. Tomáš Bezpečný",
      permitNumber: "SÚ/1234/2026",
      permitDate: addDays(today(), -80),
      handoverDate: addDays(today(), -14),
    })
    .returning();
  await seedDays(tx, project.id, CONSTRUCTION_DAYS, owner);

  const date = addDays(today(), -2);
  const [record] = await tx
    .select({ id: dailyRecords.id })
    .from(dailyRecords)
    .where(and(eq(dailyRecords.projectId, project.id), eq(dailyRecords.date, date)));
  const text = "Doplnění: dodací list betonu č. 4711 přiložen ke kontrolnímu a zkušebnímu plánu.";
  const [addendum] = await tx.insert(recordAddenda).values({ recordId: record.id, text }).returning();
  await tx.insert(signatures).values({
    projectId: project.id,
    subject: "dodatek",
    subjectId: addendum.id,
    userId: owner.id,
    signerName: owner.name,
    signerRole: owner.role,
    contentHash: addendumHash({ date, text }),
  });

  const role = "technický dozor stavebníka";
  if (supervisor) {
    await tx
      .insert(projectMembers)
      .values({ projectId: project.id, userId: supervisor.id, userName: supervisor.name, userEmail: "", role })
      .onConflictDoNothing();
    // Ukázková nepřijatá pozvánka pro autorský dozor (odkaz jde zkopírovat v „Lidé a pozvánky“).
    await tx.insert(projectInvites).values({ projectId: project.id, role: "autorský dozor", email: "" });
  }
  await seedAuthority(
    tx,
    project.id,
    {
      offset: -3,
      role,
      person: supervisor?.name ?? "Ing. Jana Dozorná",
      text: "Kontrola výztuže stropní desky před betonáží provedena, souhlasím s betonáží.",
    },
    supervisor ? { ...supervisor, role } : owner,
  );
  return project.id;
}

/** Sanitační deník (HACCP) bistra – druhý typ deníku. */
async function seedSanitation(tx: Tx, owner: Person) {
  const [project] = await tx
    .insert(projects)
    .values({
      userId: owner.id,
      diaryType: "sanitacni",
      name: "Bistro U Lípy",
      location: "Náměstí 3, Horní Ukázkov",
      investor: "Bistro Příklad s.r.o., IČO 00000000",
      contractor: "",
      siteManager: owner.name,
      designer: "",
      supervisor: "Ing. Hana Kontrolní",
      authorSupervisor: "",
      safetyCoordinator: "",
      permitNumber: "KHS-0000/2026",
      permitDate: addDays(today(), -200),
      handoverDate: addDays(today(), -14),
    })
    .returning();
  await seedDays(tx, project.id, SANITATION_DAYS, owner);
  await seedAuthority(
    tx,
    project.id,
    {
      offset: -3,
      role: "externí kontrola HACCP",
      person: "Ing. Hana Kontrolní",
      text: "Kontrola záznamů CCP a teplot za poslední měsíc – bez výhrad. Doporučeno doplnit kalibraci teploměru.",
    },
    owner,
  );
}

async function ensureTemplate(tx: Tx, userId: string, name: string, payload: object) {
  const existing = await tx.select({ id: templates.id }).from(templates).where(eq(templates.userId, userId)).limit(1);
  if (!existing.length) await tx.insert(templates).values({ userId, name, payload: payload as never });
}

const CONSTRUCTION_TEMPLATE = {
  workers: [
    { profession: "zedník", count: 3 },
    { profession: "pomocný dělník", count: 2 },
  ],
  worksText: "Zdění obvodových stěn",
  materialsText: "",
  machinesText: "Míchačka",
};

/**
 * Sdílená sada pro demo účty. Idempotentní (zámek), doplní, co chybí. `reset` nejdřív smaže
 * všechna data demo účtů (deníky, členství, šablony; záznamy, fotky v DB a podpisy kaskádou).
 */
export async function ensureDemoSet({ reset = false } = {}): Promise<string[]> {
  return db().transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('demo-set'))`);
    const emails = [...DEMO_ACCOUNTS.map((a) => a.email), LEGACY_DEMO_EMAIL];
    const users = await tx.execute<{ id: string; email: string }>(
      sql`SELECT id::text AS id, lower(email) AS email FROM neon_auth."user" WHERE lower(email) IN (${sql.join(emails, sql`, `)})`,
    );
    const ids = new Map(users.rows.map((u) => [u.email, u.id]));
    const allIds = [...ids.values()];

    // Klíče fotek smazaných deníků – po smazání z DB je smaže volající i z úložiště.
    let removedPhotos: string[] = [];
    if (reset && allIds.length) {
      const photoRows = await tx.execute<{ storage_path: string }>(sql`SELECT p.storage_path FROM photos p
        JOIN daily_records r ON r.id = p.record_id JOIN projects pr ON pr.id = r.project_id
        WHERE pr.user_id IN (${sql.join(allIds, sql`, `)})`);
      removedPhotos = photoRows.rows.map((r) => r.storage_path);
      await tx.delete(projects).where(inArray(projects.userId, allIds));
      await tx.delete(projectMembers).where(inArray(projectMembers.userId, allIds));
      await tx.delete(templates).where(inArray(templates.userId, allIds));
    }

    const person = (login: string): Person | null => {
      const account = DEMO_ACCOUNTS.find((a) => a.login === login)!;
      const id = ids.get(account.email);
      return id ? { id, name: account.name, role: account.role } : null;
    };
    const karel = person("karel");
    const jana = person("jana");
    const lucie = person("lucie");

    const firstProject = async (userId: string) =>
      (
        await tx
          .select({ id: projects.id })
          .from(projects)
          .where(eq(projects.userId, userId))
          .orderBy(asc(projects.createdAt))
          .limit(1)
      )[0]?.id;

    if (karel) {
      const existing = await firstProject(karel.id);
      if (!existing) {
        await seedConstruction(tx, karel, jana);
      } else if (jana) {
        // Jana se přihlásila až po založení Karlovy stavby: doplníme jí členství.
        await tx
          .insert(projectMembers)
          .values({ projectId: existing, userId: jana.id, userName: jana.name, userEmail: "", role: jana.role })
          .onConflictDoNothing();
      }
      await ensureTemplate(tx, karel.id, "Zdění", CONSTRUCTION_TEMPLATE);
    }
    if (lucie) {
      if (!(await firstProject(lucie.id))) await seedSanitation(tx, lucie);
      await ensureTemplate(tx, lucie.id, "Běžný provoz", {
        workers: [
          { profession: "kuchař", count: 2 },
          { profession: "obsluha", count: 2 },
        ],
        worksText: "Denní sanitace kuchyně a výdeje, dezinfekce pracovních ploch.",
        materialsText: "",
        machinesText: "",
      });
    }
    return removedPhotos;
  });
}

/** Vlastní ukázková stavba pro uživatele, který ještě nemá žádný deník (ani pozvánku do cizího). */
export async function ensureSampleProject(user: { id: string; name?: string | null; email: string }) {
  await db().transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${"demo:" + user.id}))`);
    const existing = await tx.execute(sql`SELECT 1 FROM projects WHERE user_id = ${user.id}
      UNION ALL SELECT 1 FROM project_members WHERE user_id = ${user.id} LIMIT 1`);
    if (existing.rows.length > 0) return;
    const owner = { id: user.id, name: user.name?.trim() || user.email, role: diaryType("stavebni").ownerRole };
    await seedConstruction(tx, owner, null, " (ukázka)");
    await ensureTemplate(tx, user.id, "Zdění", CONSTRUCTION_TEMPLATE);
  });
}

/** Po přihlášení: demo účty dostanou sdílenou sadu, ostatní vlastní ukázkovou stavbu. */
export async function ensureDemoData(user: { id: string; name?: string | null; email: string }) {
  if (demoAccountByEmail(user.email)) await ensureDemoSet();
  else await ensureSampleProject(user);
}
