-- Více osob na deníku a podpisy záznamů.
-- Vlastník deníku (projects.user_id) ho vede; pozvané osoby (dozor, kontrola) deník vidí
-- a zapisují vlastní záznamy oprávněných osob pod svým účtem.

CREATE TABLE project_members (
  project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  user_id text NOT NULL,
  user_name text NOT NULL DEFAULT '',
  user_email text NOT NULL DEFAULT '',
  role text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, user_id)
);
CREATE INDEX project_members_user_idx ON project_members (user_id);

-- Pozvánka odkazem: id je zároveň token v odkazu /pozvanka/<id>.
-- E-mail pozvaného smí projít registrací i mimo ALLOWED_EMAILS, dokud pozvánka není přijatá.
CREATE TABLE project_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  role text NOT NULL,
  email text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  accepted_at timestamptz,
  accepted_by text
);
CREATE INDEX project_invites_project_idx ON project_invites (project_id);

-- Kdo záznam oprávněné osoby zapsal (účet); u starých záznamů prázdné.
ALTER TABLE authority_records ADD COLUMN user_id text;

-- Podpis = kdo, kdy a otisk obsahu (SHA-256) uzavřeného dne, dodatku nebo záznamu oprávněné osoby.
-- method 'prosty' = přihlášený účet; pro kvalifikovaný elektronický podpis je připravený
-- sloupec qualified_signature (zatím se nepoužívá).
CREATE TABLE signatures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  subject text NOT NULL CHECK (subject IN ('den', 'dodatek', 'opravnena-osoba')),
  subject_id uuid NOT NULL,
  user_id text NOT NULL,
  signer_name text NOT NULL,
  signer_role text NOT NULL,
  content_hash text NOT NULL,
  method text NOT NULL DEFAULT 'prosty',
  qualified_signature text,
  signed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX signatures_subject_idx ON signatures (subject_id);
CREATE INDEX signatures_project_idx ON signatures (project_id);
