-- Stavební deník: stavby, denní záznamy, dodatky, záznamy oprávněných osob, fotky, šablony.
-- Uživatelé žijí v neon_auth (Neon Auth); tady jen jejich id jako text.
-- Oprávnění (uživatel vidí jen své stavby) hlídá server, RLS se nepoužívá.
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Identifikační list stavby (vyhláška 131/2024 Sb., příloha 12)
CREATE TABLE projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  name text NOT NULL,
  location text NOT NULL DEFAULT '',
  investor text NOT NULL DEFAULT '',
  contractor text NOT NULL DEFAULT '',
  site_manager text NOT NULL DEFAULT '',
  designer text NOT NULL DEFAULT '',
  supervisor text NOT NULL DEFAULT '',
  author_supervisor text NOT NULL DEFAULT '',
  safety_coordinator text NOT NULL DEFAULT '',
  permit_number text NOT NULL DEFAULT '',
  permit_date date,
  handover_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX projects_user_idx ON projects (user_id);

CREATE TABLE daily_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  date date NOT NULL,
  weather text,
  temp_am numeric(4, 1),
  temp_pm numeric(4, 1),
  works_text text NOT NULL DEFAULT '',
  materials_text text NOT NULL DEFAULT '',
  machines_text text NOT NULL DEFAULT '',
  tests_text text NOT NULL DEFAULT '',
  incidents_text text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  closed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, date)
);

CREATE TABLE record_workers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid NOT NULL REFERENCES daily_records (id) ON DELETE CASCADE,
  profession text NOT NULL,
  count integer NOT NULL CHECK (count > 0)
);
CREATE INDEX record_workers_record_idx ON record_workers (record_id);

-- Dodatek k uzavřenému dni (průkaznost deníku: uzavřený záznam se už nemění)
CREATE TABLE record_addenda (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid NOT NULL REFERENCES daily_records (id) ON DELETE CASCADE,
  text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX record_addenda_record_idx ON record_addenda (record_id);

-- Záznamy oprávněných osob (TDS, autorský dozor, koordinátor BOZP, stavební úřad)
CREATE TABLE authority_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
  date date NOT NULL,
  role text NOT NULL,
  person text NOT NULL,
  text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX authority_records_project_idx ON authority_records (project_id, date);

CREATE TABLE photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid NOT NULL REFERENCES daily_records (id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX photos_record_idx ON photos (record_id);

CREATE TABLE templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  name text NOT NULL,
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX templates_user_idx ON templates (user_id);
