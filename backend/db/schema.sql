-- CareConnect database schema (PostgreSQL + pgvector).
--
-- Run once, in the Supabase dashboard → SQL Editor (or `psql "$DATABASE_URL" -f db/schema.sql`).
-- Safe to re-run: everything uses IF NOT EXISTS.
--
-- Everything lives in the private "careconnect" schema. Supabase's public REST
-- API only exposes the "public" schema, so these tables can't be reached with
-- the project's anon/public key — only the backend's direct DB connection can.

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;

CREATE SCHEMA IF NOT EXISTS careconnect;
SET search_path TO careconnect, public, extensions;

-- ── Knowledge base: one row per crawled web page ────────────────────────────
CREATE TABLE IF NOT EXISTS pages (
  url             TEXT PRIMARY KEY,
  source_id       TEXT NOT NULL,             -- id from rag/sources.js
  title           TEXT,
  content_hash    TEXT NOT NULL,             -- sha256 of the extracted text
  last_seen_at    TIMESTAMPTZ NOT NULL DEFAULT now(),  -- last crawl that found it
  last_changed_at TIMESTAMPTZ NOT NULL DEFAULT now()   -- last time its text changed
);
CREATE INDEX IF NOT EXISTS pages_source_idx ON pages (source_id);

-- ── Knowledge base: text chunks + their embeddings ──────────────────────────
-- 768 dims = gemini-embedding-001 with outputDimensionality 768
-- (must match EMBED_DIM in services/embeddingService.js).
CREATE TABLE IF NOT EXISTS chunks (
  id          BIGSERIAL PRIMARY KEY,
  page_url    TEXT NOT NULL REFERENCES pages(url) ON DELETE CASCADE,
  chunk_index INT  NOT NULL,
  content     TEXT NOT NULL,
  embedding   vector(768) NOT NULL,
  UNIQUE (page_url, chunk_index)
);
CREATE INDEX IF NOT EXISTS chunks_embedding_idx
  ON chunks USING hnsw (embedding vector_cosine_ops);

-- ── Contracts (sensitive) ───────────────────────────────────────────────────
-- The contract text is encrypted by the backend (AES-256-GCM) before it is
-- stored, so the database only ever holds ciphertext. The row is keyed by the
-- SHA-256 of the user's random contract token — the token itself is never stored.
CREATE TABLE IF NOT EXISTS contracts (
  token_hash  TEXT PRIMARY KEY,
  ciphertext  BYTEA NOT NULL,
  iv          BYTEA NOT NULL,
  auth_tag    BYTEA NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS contracts_expires_idx ON contracts (expires_at);

-- ── Users ───────────────────────────────────────────────────────────────────
-- A user signs in with a phone number OR an email (one-time code, no password).
-- Their data is tied to whichever one they used, so they must keep using it.
-- The app language is NOT stored: it only changes the screens and lives on
-- the device, so switching it never touches saved data.
CREATE TABLE IF NOT EXISTS users (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone                    TEXT UNIQUE,              -- E.164, e.g. +972501234567 ("123" = demo)
  email                    TEXT UNIQUE,              -- lowercase
  translation_history_size INT  NOT NULL DEFAULT 5          -- no longer used (fixed at 10)
                           CHECK (translation_history_size IN (3, 5, 10)),
  disclaimer_version       INT,                      -- legal disclaimer version accepted
  is_demo                  BOOLEAN NOT NULL DEFAULT false,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (phone IS NOT NULL OR email IS NOT NULL)
);

-- Login sessions. Like contract tokens, only the token's SHA-256 is stored.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);

-- A signed-in user's contract lives in the same table (one per user), plus an
-- encrypted structured summary. Uploaded files are never stored, only text.
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS user_id          UUID REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS file_name        TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS summary_ciphertext BYTEA;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS summary_iv         BYTEA;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS summary_auth_tag   BYTEA;
CREATE UNIQUE INDEX IF NOT EXISTS contracts_user_idx ON contracts (user_id) WHERE user_id IS NOT NULL;

-- Legal chat history, encrypted. Capped per user by the backend (see legal.js).
CREATE TABLE IF NOT EXISTS legal_messages (
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role       TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  ciphertext BYTEA NOT NULL,      -- {text, sources}
  iv         BYTEA NOT NULL,
  auth_tag   BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS legal_messages_user_idx ON legal_messages (user_id, id);

-- Recent translations, encrypted (medical letters are personal).
-- The backend keeps at most 10 per user.
CREATE TABLE IF NOT EXISTS translations (
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ciphertext BYTEA NOT NULL,      -- {sourceText, translatedText, phonetic, note, ...}
  iv         BYTEA NOT NULL,
  auth_tag   BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS translations_user_idx ON translations (user_id, id);

-- Payslips, encrypted: the explanation (month, amounts, the lines explained in
-- every app language) and the text read from it. Max 60 per user.
CREATE TABLE IF NOT EXISTS payslips (
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ciphertext BYTEA NOT NULL,      -- {fileName, text, period, employer, gross, net, en, tl, ml, ru, details}
  iv         BYTEA NOT NULL,
  auth_tag   BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS payslips_user_idx ON payslips (user_id, id);

-- The original payslip files (PDF / photos), encrypted, so users can download
-- them later. Deleted together with their payslip.
CREATE TABLE IF NOT EXISTS payslip_files (
  payslip_id BIGINT PRIMARY KEY REFERENCES payslips(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ciphertext BYTEA NOT NULL,      -- [{name, mimeType, base64}]
  iv         BYTEA NOT NULL,
  auth_tag   BYTEA NOT NULL,
  bytes      INTEGER NOT NULL,    -- original size, to watch the database size
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS payslip_files_user_idx ON payslip_files (user_id);

-- The user's first name (home greeting, caregivers list) and its spelling in
-- every app language's letters, e.g. {"en":"Rohit","hi":"रोहित","ta":"ரோஹித்",…}.
ALTER TABLE users ADD COLUMN IF NOT EXISTS display_name TEXT CHECK (char_length(display_name) <= 30);
ALTER TABLE users ADD COLUMN IF NOT EXISTS display_name_i18n JSONB;
-- Names may be a full name or a nickname: up to 30 characters (was 20).
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_display_name_check;
ALTER TABLE users ADD CONSTRAINT users_display_name_check CHECK (char_length(display_name) <= 30);

-- ── Community: find caregivers in your city and ask to connect ────────────
-- Safe by design: no location, no photos, no free text. A user who joins the
-- list shows only a first name and the city / neighborhood they chose. Contact
-- requests use fixed messages; a phone number is shared only after the other
-- person accepts, and only if the user types it in (stored encrypted).
CREATE TABLE IF NOT EXISTS community_profiles (
  user_id      UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  public_id    UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),   -- what other users see, never the user id
  display_name TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 30),
  city         TEXT NOT NULL CHECK (char_length(city) <= 60),
  neighborhood TEXT CHECK (char_length(neighborhood) <= 60),
  language     TEXT CHECK (char_length(language) <= 5),          -- app language: en / tl / ml / ru
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS community_profiles_city_idx ON community_profiles (city);
ALTER TABLE community_profiles DROP CONSTRAINT IF EXISTS community_profiles_display_name_check;
ALTER TABLE community_profiles ADD CONSTRAINT community_profiles_display_name_check CHECK (char_length(display_name) BETWEEN 1 AND 30);
-- listed = on the "Near you → Caregivers" list. Places ("I want to go",
-- invites) need the list; listed = false is left from a short time when they
-- didn't (such people join the list to use places again; they may have no city '').
ALTER TABLE community_profiles ADD COLUMN IF NOT EXISTS listed BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS contact_requests (
  id              BIGSERIAL PRIMARY KEY,
  from_user       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message_key     TEXT NOT NULL CHECK (char_length(message_key) <= 30),
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'blocked')),
  from_phone_ct   BYTEA, from_phone_iv BYTEA, from_phone_tag BYTEA,   -- requester's phone, after acceptance
  to_phone_ct     BYTEA, to_phone_iv   BYTEA, to_phone_tag   BYTEA,   -- the other person's phone, if they share it
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  responded_at    TIMESTAMPTZ,
  UNIQUE (from_user, to_user),
  CHECK (from_user <> to_user)
);
CREATE INDEX IF NOT EXISTS contact_requests_to_idx ON contact_requests (to_user, status);
-- "Visit together" requests name the place (e.g. "nazareth").
ALTER TABLE contact_requests ADD COLUMN IF NOT EXISTS place_id TEXT CHECK (char_length(place_id) <= 40);

-- "I want to go there": places (e.g. Nazareth) a user on the list wants to visit,
-- so others who want to go can invite them. Removed when they leave the list.
CREATE TABLE IF NOT EXISTS place_interests (
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  place_id   TEXT NOT NULL CHECK (char_length(place_id) <= 40),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, place_id)
);
CREATE INDEX IF NOT EXISTS place_interests_place_idx ON place_interests (place_id);

-- ── Tasks and journal (personal, encrypted) ────────────────────────────────
-- The caregiver's to-do list and the Burden / Gratitude books. The texts are
-- encrypted like everything personal (tasks can name medicines, the journal is
-- private). Example items for new users are stored with an "exampleKey" instead
-- of a text, so the app shows them in its current language.
CREATE TABLE IF NOT EXISTS tasks (
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ciphertext BYTEA NOT NULL,      -- {label, time} or {exampleKey, time}
  iv         BYTEA NOT NULL,
  auth_tag   BYTEA NOT NULL,
  done_at    TIMESTAMPTZ,         -- null = still to do; set = completed
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tasks_user_idx ON tasks (user_id, id);

CREATE TABLE IF NOT EXISTS journal_entries (
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ciphertext BYTEA NOT NULL,      -- {book, mood, text} or {book, mood, exampleKey}
  iv         BYTEA NOT NULL,
  auth_tag   BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS journal_entries_user_idx ON journal_entries (user_id, created_at);

-- When the example tasks / journal entries were added for this user (once only,
-- so deleting them doesn't bring them back).
ALTER TABLE users ADD COLUMN IF NOT EXISTS tasks_examples_at   TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS journal_examples_at TIMESTAMPTZ;

-- When the user first saw the welcome guide (the bottom-nav buttons), so it opens
-- only after their first sign-in. Menu → App Guide opens it any time.
ALTER TABLE users ADD COLUMN IF NOT EXISTS guide_seen_at TIMESTAMPTZ;

-- ── Community: only for caregivers who added a checked work contract ────────
-- When a contract is uploaded (Assistant), the AI checks that it's a real
-- caregiver employment contract and reads the worker's name; the people features
-- of the Community open when the profile name matches it (services/contractCheck.js).
ALTER TABLE users ADD COLUMN IF NOT EXISTS contract_ok         BOOLEAN;      -- null: no contract checked yet
ALTER TABLE users ADD COLUMN IF NOT EXISTS contract_name_ok    BOOLEAN;      -- the profile name matches it
ALTER TABLE users ADD COLUMN IF NOT EXISTS contract_checked_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS contract_check      BYTEA;        -- encrypted {workerName, workerFirstName, reason}
ALTER TABLE users ADD COLUMN IF NOT EXISTS contract_check_iv   BYTEA;
ALTER TABLE users ADD COLUMN IF NOT EXISTS contract_check_tag  BYTEA;

-- ── Health goals (Tasks page: water, steps, exercise) ───────────────────────
-- One row per user per day (the user's own day), so the counts follow the user
-- to any phone. The counts are health data: encrypted like everything personal.
-- The goals are only numbers (e.g. 8 glasses; 0 = off), kept on the user.
CREATE TABLE IF NOT EXISTS health_days (
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day        DATE NOT NULL,
  ciphertext BYTEA NOT NULL,      -- {water, steps, exercise}
  iv         BYTEA NOT NULL,
  auth_tag   BYTEA NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, day)
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS health_goals JSONB;   -- {water, steps, exercise}

-- ── Usage: time in the app and pages viewed (measured, not asked) ───────────
-- One row per page view: which page ("Translator", "Info:scams", "Tasks"…), when it
-- opened, and the seconds it was really in use: on the screen, and touched / typed in
-- during the last 5 minutes. The app sends an open view again every minute, so the row
-- is updated (view_id). A new session starts after 30 minutes away from the app.
-- Only page names and times: nothing the user types or says. Not encrypted, so it can
-- be counted (the privacy page says so).
CREATE TABLE IF NOT EXISTS usage_page_views (
  user_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  view_id        UUID NOT NULL,
  session_id     UUID NOT NULL,
  page           TEXT NOT NULL,
  started_at     TIMESTAMPTZ NOT NULL,
  active_seconds INT  NOT NULL DEFAULT 0,
  platform       TEXT,              -- web / ios / android
  app_lang       TEXT,              -- en, tl, ml, ru, hi, ta, es
  PRIMARY KEY (user_id, view_id)
);
CREATE INDEX IF NOT EXISTS usage_page_views_time_idx ON usage_page_views (started_at);

-- The KPIs (Israel days; the demo account is left out). In the SQL Editor, e.g.:
--   SELECT * FROM careconnect.usage_daily ORDER BY day DESC;
-- "who" is the account's phone (or email, for email sign-ins); user_id links to the other tables.
-- (Dropped and made again: a view's columns can't be reordered in place.)
DROP VIEW IF EXISTS usage_daily, usage_sessions;

-- Per user per day: sessions, pages viewed, minutes in use.
CREATE VIEW usage_daily AS
SELECT COALESCE(u.phone, u.email)                  AS who,
       (v.started_at AT TIME ZONE 'Asia/Jerusalem')::date AS day,
       COUNT(DISTINCT v.session_id)                AS sessions,
       COUNT(*)                                    AS pages_viewed,
       ROUND(SUM(v.active_seconds) / 60.0, 1)      AS active_minutes,
       v.user_id
FROM usage_page_views v JOIN users u ON u.id = v.user_id
WHERE NOT u.is_demo
GROUP BY v.user_id, u.phone, u.email, (v.started_at AT TIME ZONE 'Asia/Jerusalem')::date;

-- One row per session: when, how long, how many pages.
CREATE VIEW usage_sessions AS
SELECT COALESCE(u.phone, u.email)                  AS who,
       MIN(v.started_at)                           AS started_at,
       (MIN(v.started_at) AT TIME ZONE 'Asia/Jerusalem')::date AS day,
       COUNT(*)                                    AS pages_viewed,
       ROUND(SUM(v.active_seconds) / 60.0, 1)      AS active_minutes,
       MAX(v.platform)                             AS platform,
       v.user_id, v.session_id
FROM usage_page_views v JOIN users u ON u.id = v.user_id
WHERE NOT u.is_demo
GROUP BY v.user_id, u.phone, u.email, v.session_id;

-- Per user: minutes in each of the 5 sections of the bottom bar (all the time measured).
-- The pages opened from Home's cards (the guides "Info:…", Payslips, Remittance) count as
-- Home; Tasks and Journal are Personal. Left out: the top menu's pages (Profile, Settings and
-- the privacy / terms / disclaimer pages it opens).
DROP VIEW IF EXISTS usage_by_section;
CREATE VIEW usage_by_section AS
WITH s AS (
  SELECT v.user_id, v.active_seconds,
         CASE
           WHEN v.page = 'Translator' THEN 'translator'
           WHEN v.page = 'Assistant'  THEN 'assistant'
           WHEN v.page = 'Community'  THEN 'community'
           WHEN v.page IN ('Tasks', 'Journal') THEN 'personal'
           WHEN v.page IN ('Home', 'Payslips', 'Remittance') THEN 'home'
           WHEN v.page LIKE 'Info:%' AND v.page NOT IN ('Info:privacy', 'Info:terms', 'Info:disclaimer') THEN 'home'
         END AS section
  FROM usage_page_views v
)
SELECT COALESCE(u.phone, u.email)                                                     AS who,
       ROUND(COALESCE(SUM(s.active_seconds) FILTER (WHERE s.section = 'translator'), 0) / 60.0, 1) AS translator_minutes,
       ROUND(COALESCE(SUM(s.active_seconds) FILTER (WHERE s.section = 'assistant'), 0) / 60.0, 1)  AS assistant_minutes,
       ROUND(COALESCE(SUM(s.active_seconds) FILTER (WHERE s.section = 'home'), 0) / 60.0, 1)       AS home_minutes,
       ROUND(COALESCE(SUM(s.active_seconds) FILTER (WHERE s.section = 'community'), 0) / 60.0, 1)  AS community_minutes,
       ROUND(COALESCE(SUM(s.active_seconds) FILTER (WHERE s.section = 'personal'), 0) / 60.0, 1)   AS personal_minutes,
       ROUND(SUM(s.active_seconds) / 60.0, 1)                                         AS total_minutes,
       s.user_id
FROM s JOIN users u ON u.id = s.user_id
WHERE NOT u.is_demo AND s.section IS NOT NULL
GROUP BY s.user_id, u.phone, u.email;

-- Per page: views, users, hours in use.
CREATE OR REPLACE VIEW usage_pages AS
SELECT v.page,
       COUNT(*)                                    AS views,
       COUNT(DISTINCT v.user_id)                   AS users,
       ROUND(SUM(v.active_seconds) / 3600.0, 2)    AS active_hours,
       ROUND(AVG(v.active_seconds))                AS avg_seconds_per_view
FROM usage_page_views v JOIN users u ON u.id = v.user_id
WHERE NOT u.is_demo
GROUP BY v.page;

-- ── Lock the tables down for Supabase's API roles ───────────────────────────
-- Row Level Security on with no policies = anon/authenticated see nothing.
-- (The backend connects as the database owner, which bypasses RLS.)
ALTER TABLE pages          ENABLE ROW LEVEL SECURITY;
ALTER TABLE chunks         ENABLE ROW LEVEL SECURITY;
ALTER TABLE contracts      ENABLE ROW LEVEL SECURITY;
ALTER TABLE users          ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE legal_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE translations   ENABLE ROW LEVEL SECURITY;
ALTER TABLE payslips       ENABLE ROW LEVEL SECURITY;
ALTER TABLE payslip_files  ENABLE ROW LEVEL SECURITY;
ALTER TABLE community_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_requests   ENABLE ROW LEVEL SECURITY;
ALTER TABLE place_interests    ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks              ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entries    ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_days        ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_page_views   ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON ALL TABLES IN SCHEMA careconnect FROM anon, authenticated;
    REVOKE ALL ON SCHEMA careconnect FROM anon, authenticated;
  END IF;
END $$;
