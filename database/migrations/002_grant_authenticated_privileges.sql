-- ============================================================================
-- Migration: 002_grant_authenticated_privileges.sql
-- Description: Grants least-privilege schema and table permissions to the
--              Supabase `authenticated` role so RLS policies evaluate for
--              signed-in users, while keeping `anon` and `PUBLIC` denied.
-- ============================================================================

-- Allow the authenticated role to resolve objects in the public schema
GRANT USAGE ON SCHEMA public TO authenticated;

-- Defense-in-depth: ensure unauthenticated roles have no direct table privileges
REVOKE ALL ON TABLE
  public.profiles,
  public.projects,
  public.modules,
  public.dependencies,
  public.simulations
FROM PUBLIC, anon;

-- Least-privilege table grants aligned 1:1 with existing RLS policies
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.projects TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.modules TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.dependencies TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.simulations TO authenticated;
