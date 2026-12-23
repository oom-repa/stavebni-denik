-- Přijatá odeslání zpětné vazby za poslední den (lib/feedback-limit.ts): limit na adresu, účet a celou appku.
-- ip_hash je otisk adresy, ne adresa; řádky starší než den maže další odeslání.
CREATE TABLE feedback_hits (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ip_hash text NOT NULL,
  user_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX feedback_hits_created_at_idx ON feedback_hits (created_at);
