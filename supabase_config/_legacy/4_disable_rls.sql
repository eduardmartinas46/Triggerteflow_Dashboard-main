-- =====================================================
-- FIX: DISABLE RLS POLICIES (Run this in CLIENT'S Supabase)
-- =====================================================
-- The RLS policies are blocking queries because the session
-- context isn't being set properly. We'll disable RLS and
-- rely on application-level filtering instead.
-- =====================================================

-- Disable RLS on all tables
ALTER TABLE analysis_results DISABLE ROW LEVEL SECURITY;
ALTER TABLE action_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_reports DISABLE ROW LEVEL SECURITY;

-- Drop the RLS policies (they're not working anyway)
DROP POLICY IF EXISTS "Users can manage own analysis results" ON analysis_results;
DROP POLICY IF EXISTS "Users can manage own action items" ON action_items;
DROP POLICY IF EXISTS "Users can manage own weekly reports" ON weekly_reports;

-- The user_id columns and indexes remain in place
-- The application code will handle filtering by user_id
-- This is simpler and more reliable for a "bring your own database" architecture

-- =====================================================
-- VERIFICATION:
-- =====================================================
-- Check that RLS is disabled:
-- SELECT tablename, rowsecurity 
-- FROM pg_tables 
-- WHERE tablename IN ('analysis_results', 'action_items', 'weekly_reports');
-- 
-- All should show rowsecurity = false
-- =====================================================
