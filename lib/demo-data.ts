import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

// Ukázková data pro každého uživatele: kdo ještě nemá žádnou stavbu, dostane po přihlášení
// jednu fiktivní stavbu s posledními 5 dny zápisů (obsah jako v seed.sql, data posunutá k dnešku).
// Idempotentní: zámek na uživatele + kontrola, že stavbu ještě nemá.

export async function ensureDemoData(userId: string) {
  await db().transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${"demo:" + userId}))`);
    const existing = await tx.execute(sql`SELECT 1 FROM projects WHERE user_id = ${userId}
      UNION ALL SELECT 1 FROM project_members WHERE user_id = ${userId} LIMIT 1`);
    if (existing.rows.length > 0) return;

    const project = await tx.execute<{ id: string }>(sql`
      INSERT INTO projects (user_id, name, location, investor, contractor, site_manager, designer, supervisor,
        author_supervisor, safety_coordinator, permit_number, permit_date, handover_date)
      VALUES (${userId}, 'Rodinný dům Lipová (ukázka)', 'Lipová 12, Horní Ukázkov, parc. č. 123/4',
        'Jana Ukázková, Lipová 10, Horní Ukázkov', 'Stavby Příklad s.r.o., IČO 00000000', 'Ing. Petr Vzorový',
        'Ing. arch. Eva Návrhová', 'Ing. Karel Dozorný', 'Ing. arch. Eva Návrhová', 'Bc. Tomáš Bezpečný',
        'SÚ/1234/2026', current_date - 80, current_date - 14)
      RETURNING id`);
    const pid = project.rows[0].id;

    await tx.execute(sql`
      INSERT INTO daily_records (project_id, date, weather, temp_am, temp_pm, works_text, materials_text, machines_text,
        tests_text, incidents_text, status, closed_at)
      VALUES
        (${pid}, current_date - 4, 'zataženo', 2, 5, 'Bednění stropní desky nad 1. NP, osazení výztuže – spodní vrstva.',
          'Betonářská výztuž B500B – 2,4 t', 'Autojeřáb 30 t', '', '', 'closed', now() - interval '4 days'),
        (${pid}, current_date - 3, 'polojasno', 0, 4, 'Dokončení výztuže stropní desky, prostupy pro TZB.',
          '', 'Autojeřáb 30 t', 'Převzetí výztuže TDS před betonáží – bez závad.', '', 'closed', now() - interval '3 days'),
        (${pid}, current_date - 2, 'jasno', -2, 3, 'Betonáž stropní desky nad 1. NP, vibrace, ošetřování betonu.',
          'Beton C25/30 XC1 – 18 m³', 'Autočerpadlo, ponorné vibrátory', 'Odběr 3 zkušebních krychlí.', '', 'closed', now() - interval '2 days'),
        (${pid}, current_date - 1, 'déšť', 3, 6, 'Ošetřování betonu (zakrytí fólií), příprava zdiva 2. NP – rozměření.',
          'Cihelné bloky 30 cm – 4 palety', '', '', 'Práce na stropě přerušeny 13–15 h kvůli dešti.', 'open', NULL),
        (${pid}, current_date, 'zataženo', 1, 4, 'Zdění obvodových stěn 2. NP – první řady.',
          'Zdicí malta – 40 pytlů', 'Míchačka', '', '', 'open', NULL)`);

    await tx.execute(sql`
      INSERT INTO record_workers (record_id, profession, count)
      SELECT r.id, w.profession, w.count
      FROM daily_records r
      CROSS JOIN (VALUES ('tesař', 3), ('železář', 2), ('pomocný dělník', 1)) AS w(profession, count)
      WHERE r.project_id = ${pid} AND r.date <= current_date - 2`);
    await tx.execute(sql`
      INSERT INTO record_workers (record_id, profession, count)
      SELECT r.id, w.profession, w.count
      FROM daily_records r
      CROSS JOIN (VALUES ('zedník', 3), ('pomocný dělník', 2)) AS w(profession, count)
      WHERE r.project_id = ${pid} AND r.date > current_date - 2`);

    await tx.execute(sql`
      INSERT INTO record_addenda (record_id, text)
      SELECT id, 'Doplnění: dodací list betonu č. 4711 přiložen ke kontrolnímu a zkušebnímu plánu.'
      FROM daily_records WHERE project_id = ${pid} AND date = current_date - 2`);

    await tx.execute(sql`
      INSERT INTO authority_records (project_id, date, role, person, text)
      VALUES (${pid}, current_date - 3, 'technický dozor stavebníka', 'Ing. Karel Dozorný',
        'Kontrola výztuže stropní desky před betonáží provedena, souhlasím s betonáží.')`);

    await tx.execute(sql`
      INSERT INTO templates (user_id, name, payload)
      SELECT ${userId}, 'Zdění', '{"workers":[{"profession":"zedník","count":3},{"profession":"pomocný dělník","count":2}],"worksText":"Zdění obvodových stěn","materialsText":"","machinesText":"Míchačka"}'::jsonb
      WHERE NOT EXISTS (SELECT 1 FROM templates WHERE user_id = ${userId})`);
  });
}
