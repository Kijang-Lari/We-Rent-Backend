-- Team 1 security: the backend reaches these tables only through its trusted
-- direct database connection. Supabase's Data API roles (anon, authenticated)
-- must not read or write them. service_role privileges are left unchanged.
-- Prisma cannot express RLS or GRANT/REVOKE in schema.prisma, so they live here.

-- EnableRowLevelSecurity
-- No policies are created, so roles subject to RLS see no rows. The table owner
-- (the role that runs the migrations and the backend) is not subject to RLS
-- because FORCE ROW LEVEL SECURITY is not used.
ALTER TABLE "Product" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Review" ENABLE ROW LEVEL SECURITY;

-- RevokeDataApiPrivileges
-- Removes the table privileges Supabase's default privileges grant to anon and
-- authenticated. Guarded so the migration also runs on plain PostgreSQL
-- (local databases, CI) where these roles do not exist.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE "Product", "Review" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE "Product", "Review" FROM authenticated;
  END IF;
END $$;

-- ProtectPrismaMigrationHistory
-- Prisma creates public._prisma_migrations itself (outside the migration files),
-- so it receives the same default privileges. Apply the same protection when the
-- table exists; Prisma writes to it as the owner, which RLS does not restrict.
DO $$
BEGIN
  IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
    ALTER TABLE public._prisma_migrations ENABLE ROW LEVEL SECURITY;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
      REVOKE ALL ON TABLE public._prisma_migrations FROM anon;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      REVOKE ALL ON TABLE public._prisma_migrations FROM authenticated;
    END IF;
  END IF;
END $$;
