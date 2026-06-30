-- ============================================================================
-- bootstrap-db.sql
--
-- ONE-TIME database bootstrap for a fresh PostgreSQL server (e.g. the `postgres` container).
-- Creates the application LOGIN ROLE and the DATABASE it owns. Prisma migrations
-- (`prisma migrate deploy`) then create the *tables* inside this database — they
-- CANNOT create the role/database themselves, which is why this runs first.
--
-- RUN AS A SUPERUSER (e.g. the `postgres` user), connected to any existing db
-- (typically the default `postgres` database):
--
--   psql "postgresql://postgres:<admin-pw>@<nas-ip>:5432/postgres" -f scripts/bootstrap-db.sql
--
--   …or in Adminer: log in as `postgres`, then run the DO block, then run the
--   CREATE DATABASE line on its own (ignore "already exists" on re-runs).
--
-- IMPORTANT: the role name, password, and database name below MUST match the
-- DATABASE_URL the migrate/app containers use, i.e.
--   postgresql://asyncchaos:<password>@postgres:5432/asyncchaos
-- Change the password here and keep it in sync with that secret.
-- ============================================================================

-- ── Application login role (idempotent via DO block) ────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'asyncchaos') THEN
    CREATE ROLE asyncchaos LOGIN PASSWORD 'L6ukg?zhmpWBR!asU3I4';
  ELSE
    -- Keep the password in sync on re-run (optional; comment out to leave as-is)
    ALTER ROLE asyncchaos WITH LOGIN PASSWORD 'L6ukg?zhmpWBR!asU3I4';
  END IF;
END
$$;

-- ── Application database, owned by the app role ────────────────────────────
-- Postgres has no "CREATE DATABASE IF NOT EXISTS" and it can't run inside a
-- transaction/DO block, so just run the bare statement. On a re-run it will
-- error with "database already exists" — that's harmless, skip it.
-- (Do NOT wrap this in BEGIN/COMMIT, and in Adminer leave the transaction
-- checkbox unchecked, or you'll get "CREATE DATABASE cannot run inside a
-- transaction block".)
CREATE DATABASE asyncchaos OWNER asyncchaos;

-- Ensure ownership is correct even if the database already existed (idempotent).
ALTER DATABASE asyncchaos OWNER TO asyncchaos;
