-- Radar Beira — esquema PostgreSQL + PostGIS
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE SEQUENCE IF NOT EXISTS protocol_seq START 1;

CREATE TABLE IF NOT EXISTS occurrences (
  protocol             TEXT PRIMARY KEY CHECK (protocol ~ '^BEI-[0-9]{4}-[0-9]{4,}$'),
  category             TEXT NOT NULL CHECK (category IN ('ENCHANTES_DRENAGEM','CONTENTORES_LIXO','VIAS_BURACOS','ILUMINACAO','SANEAMENTO')),
  risk                 TEXT NOT NULL CHECK (risk IN ('MODERADO','ALTO','CRITICO')),
  status               TEXT NOT NULL DEFAULT 'RECEBIDO'
                       CHECK (status IN ('RECEBIDO','EM_ANALISE','ATRIBUIDO','EM_EXECUCAO','RESOLVIDO','REJEITADO_DUPLICADO')),
  description          TEXT NOT NULL,
  neighborhood         TEXT NOT NULL,
  geom                 GEOGRAPHY(Point, 4326) NOT NULL,
  photo_url            TEXT,
  resolution_photo_url TEXT,
  reporter_name        TEXT,
  assignee             TEXT,
  confirmations        INTEGER NOT NULL DEFAULT 0 CHECK (confirmations >= 0),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at          TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS occurrence_history (
  id        BIGSERIAL PRIMARY KEY,
  protocol  TEXT NOT NULL REFERENCES occurrences(protocol) ON DELETE CASCADE,
  status    TEXT NOT NULL,
  at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  note      TEXT,
  by        TEXT
);

CREATE INDEX IF NOT EXISTS occurrences_geom_gix ON occurrences USING GIST (geom);
CREATE INDEX IF NOT EXISTS occurrences_status_idx ON occurrences (status);
CREATE INDEX IF NOT EXISTS occurrences_category_idx ON occurrences (category);
CREATE INDEX IF NOT EXISTS occurrences_neighborhood_idx ON occurrences (neighborhood);
CREATE INDEX IF NOT EXISTS history_protocol_idx ON occurrence_history (protocol);

-- Exemplo: ocorrências da mesma categoria num raio de 50 m (usado na prioridade)
-- SELECT b.protocol FROM occurrences a JOIN occurrences b
--   ON a.protocol <> b.protocol AND a.category = b.category AND ST_DWithin(a.geom, b.geom, 50)
-- WHERE a.protocol = 'BEI-2026-0001';
