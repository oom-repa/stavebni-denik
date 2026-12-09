-- Zpětná vazba z appky (tlačítko „Zpětná vazba“ a otázky ve správnou chvíli)
-- a doba zápisu dne (otevření editoru → uzavření dne), slib appky je zápis za 2 minuty.
-- Zpětná vazba nikdy neobsahuje obsah deníku, jen text od uživatele a technický kontext.

ALTER TABLE daily_records ADD COLUMN entry_seconds integer;

CREATE TABLE feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  kind text NOT NULL CHECK (kind IN ('chyba', 'napad', 'dojem', 'otazka')),
  text text,
  who text,
  -- Odpověď na otázku: id otázky, její znění a palec nahoru (true) / dolů (false).
  question_id text,
  question text,
  thumbs_up boolean,
  -- Ke kterému uzavřenému dni odpověď patří (otázka po uzavření dne).
  record_id uuid REFERENCES daily_records (id) ON DELETE SET NULL,
  -- Kdo: přihlášený účet a role (bez FK, uživatelé jsou v neon_auth), štítek z odkazu ?od=jmeno.
  user_id text,
  user_email text,
  user_role text,
  od text,
  -- Technický kontext: adresa stránky, verze, prohlížeč, okno, poslední chyba z konzole.
  context jsonb NOT NULL DEFAULT '{}',
  github_issue_url text
);
CREATE INDEX feedback_created_idx ON feedback (created_at DESC);
CREATE INDEX feedback_record_idx ON feedback (record_id);
