-- Typ deníku (lib/diary-types.ts): stavební, sanitační (HACCP)… Pole záznamu se liší jen popisky,
-- ukládají se do stejných sloupců. Stávající deníky jsou stavební.
ALTER TABLE projects ADD COLUMN diary_type text NOT NULL DEFAULT 'stavebni';

-- Zájem o placenou verzi (fake door): zobrazení stránky „Placená verze“ a odeslaný zájem.
-- Ceny v appce nejsou, sbírá se jen zájem a co by placená verze musela umět.
CREATE TABLE paid_interest (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  event text NOT NULL CHECK (event IN ('zobrazeni', 'zajem')),
  -- Odkud člověk přišel (hlavička, přehled deníků, druhý deník…)
  source text,
  -- O jaký typ deníku má zájem (u zobrazení typ jeho prvního deníku)
  diary_type text,
  email text,
  note text,
  user_id text,
  od text
);
CREATE INDEX paid_interest_created_idx ON paid_interest (created_at DESC);
