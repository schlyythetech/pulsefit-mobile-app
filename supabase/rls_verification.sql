-- ============================================================================
-- PulseFit — SQL Editor RLS Policy Verification Script
-- Run in Supabase Dashboard -> SQL Editor AFTER running schema.sql / migrations.
-- ============================================================================

-- 1. Confirm RLS is ENABLED on EVERY table in public schema
SELECT
  schemaname,
  tablename,
  rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 2. Inspect all active RLS policies on public tables and storage.objects
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual AS using_expression,
  with_check AS with_check_expression
FROM pg_policies
WHERE schemaname IN ('public', 'storage')
  AND tablename IN (
    'profiles',
    'exercises',
    'workout_plans',
    'workout_sessions',
    'weight_logs',
    'user_achievements',
    'objects'
  )
ORDER BY schemaname, tablename, cmd, policyname;

-- 3. Confirm private 'avatars' bucket configuration (public = false, 2MB limit)
SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id = 'avatars';
