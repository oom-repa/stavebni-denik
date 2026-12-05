-- Fiktivní ukázková stavba s 5 dny záznamů pro demo účet (účet musí existovat – zaregistrujte ho v appce).
-- Idempotentní: když stavba už existuje, nic se nepřidá. Spouštět ručně: npm run db:seed
DO $$
DECLARE
  uid text := (SELECT id::text FROM neon_auth."user" WHERE email = 'demo@stavebni-denik-demo.cz');
  pid uuid;
  rid uuid;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Demo účet demo@stavebni-denik-demo.cz neexistuje – nejdřív se zaregistrujte.';
  END IF;
  IF EXISTS (SELECT 1 FROM projects WHERE user_id = uid AND name = 'Rodinný dům Lipová') THEN
    RETURN;
  END IF;

  INSERT INTO projects (user_id, name, location, investor, contractor, site_manager, designer, supervisor,
    author_supervisor, safety_coordinator, permit_number, permit_date, handover_date)
  VALUES (uid, 'Rodinný dům Lipová', 'Lipová 12, Horní Ukázkov, parc. č. 123/4',
    'Jana Ukázková, Lipová 10, Horní Ukázkov', 'Stavby Příklad s.r.o., IČO 00000000', 'Ing. Petr Vzorový',
    'Ing. arch. Eva Návrhová', 'Ing. Karel Dozorný', 'Ing. arch. Eva Návrhová', 'Bc. Tomáš Bezpečný',
    'SÚ/1234/2026', '2026-09-15', '2026-11-23')
  RETURNING id INTO pid;

  INSERT INTO daily_records (project_id, date, weather, temp_am, temp_pm, works_text, materials_text, machines_text,
    tests_text, incidents_text, status, closed_at)
  VALUES
    (pid, '2026-11-30', 'zataženo', 2, 5, 'Bednění stropní desky nad 1. NP, osazení výztuže – spodní vrstva.',
      'Betonářská výztuž B500B – 2,4 t', 'Autojeřáb 30 t', '', '', 'closed', '2026-11-30 16:30+01'),
    (pid, '2026-12-01', 'polojasno', 0, 4, 'Dokončení výztuže stropní desky, prostupy pro TZB.',
      '', 'Autojeřáb 30 t', 'Převzetí výztuže TDS před betonáží – bez závad.', '', 'closed', '2026-12-01 16:00+01'),
    (pid, '2026-12-02', 'jasno', -2, 3, 'Betonáž stropní desky nad 1. NP, vibrace, ošetřování betonu.',
      'Beton C25/30 XC1 – 18 m³', 'Autočerpadlo, ponorné vibrátory', 'Odběr 3 zkušebních krychlí.', '', 'closed', '2026-12-02 17:15+01'),
    (pid, '2026-12-03', 'déšť', 3, 6, 'Ošetřování betonu (zakrytí fólií), příprava zdiva 2. NP – rozměření.',
      'Cihelné bloky 30 cm – 4 palety', '', '', 'Práce na stropě přerušeny 13–15 h kvůli dešti.', 'open', NULL),
    (pid, '2026-12-04', 'zataženo', 1, 4, 'Zdění obvodových stěn 2. NP – první řady.',
      'Zdicí malta – 40 pytlů', 'Míchačka', '', '', 'open', NULL);

  INSERT INTO record_workers (record_id, profession, count)
  SELECT r.id, w.profession, w.count
  FROM daily_records r
  CROSS JOIN (VALUES ('tesař', 3), ('železář', 2), ('pomocný dělník', 1)) AS w(profession, count)
  WHERE r.project_id = pid AND r.date <= '2026-12-02';
  INSERT INTO record_workers (record_id, profession, count)
  SELECT r.id, w.profession, w.count
  FROM daily_records r
  CROSS JOIN (VALUES ('zedník', 3), ('pomocný dělník', 2)) AS w(profession, count)
  WHERE r.project_id = pid AND r.date > '2026-12-02';

  SELECT id INTO rid FROM daily_records WHERE project_id = pid AND date = '2026-12-02';
  INSERT INTO record_addenda (record_id, text, created_at)
  VALUES (rid, 'Doplnění: dodací list betonu č. 4711 přiložen ke kontrolnímu a zkušebnímu plánu.', '2026-12-03 08:10+01');

  INSERT INTO authority_records (project_id, date, role, person, text)
  VALUES (pid, '2026-12-01', 'technický dozor stavebníka', 'Ing. Karel Dozorný',
    'Kontrola výztuže stropní desky před betonáží provedena, souhlasím s betonáží.');

  INSERT INTO templates (user_id, name, payload)
  VALUES (uid, 'Zdění', '{"workers":[{"profession":"zedník","count":3},{"profession":"pomocný dělník","count":2}],"worksText":"Zdění obvodových stěn","materialsText":"","machinesText":"Míchačka"}');
END $$;
