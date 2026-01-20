-- =====================================================
-- COMPLETE FRESH START - CLIENT DATABASE SETUP
-- =====================================================
-- Run this ENTIRE file in your CLIENT Supabase database
-- (The one where you store business data, NOT the auth database)
-- =====================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. WEEKLY REPORTS TABLE
-- =====================================================
DROP TABLE IF EXISTS weekly_reports CASCADE;

CREATE TABLE weekly_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('monitor', 'optimize', 'analyze')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'implemented', 'dismissed')),
  date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_weekly_reports_user_id ON weekly_reports(user_id);
CREATE INDEX idx_weekly_reports_date ON weekly_reports(date DESC);
CREATE INDEX idx_weekly_reports_type ON weekly_reports(type);
CREATE INDEX idx_weekly_reports_status ON weekly_reports(status);

-- =====================================================
-- 2. ANALYSIS RESULTS TABLE
-- =====================================================
DROP TABLE IF EXISTS analysis_results CASCADE;

CREATE TABLE analysis_results (
  user_id TEXT NOT NULL,
  tool_type TEXT NOT NULL CHECK (tool_type IN ('reimbursement', 'profit', 'conversion')),
  data JSONB NOT NULL,
  last_updated TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, tool_type)
);

CREATE INDEX idx_analysis_results_user_id ON analysis_results(user_id);

-- =====================================================
-- 3. ACTION ITEMS TABLE
-- =====================================================
DROP TABLE IF EXISTS action_items CASCADE;

CREATE TABLE action_items (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  unique_key TEXT NOT NULL,
  tool TEXT NOT NULL,
  description TEXT,
  financial_impact NUMERIC DEFAULT 0,
  time_estimate TEXT,
  priority TEXT CHECK (priority IN ('high', 'medium', 'low')),
  source_identifier TEXT,
  completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  UNIQUE(user_id, unique_key)
);

CREATE INDEX idx_action_items_user_id ON action_items(user_id);
CREATE INDEX idx_action_items_completed ON action_items(completed);
CREATE INDEX idx_action_items_tool ON action_items(tool);

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================
-- Run these to verify everything is set up correctly:
--
-- SELECT table_name, column_name, data_type 
-- FROM information_schema.columns 
-- WHERE table_schema = 'public' 
-- AND table_name IN ('weekly_reports', 'analysis_results', 'action_items')
-- ORDER BY table_name, ordinal_position;
--
-- SELECT tablename, rowsecurity 
-- FROM pg_tables 
-- WHERE schemaname = 'public'
-- AND tablename IN ('weekly_reports', 'analysis_results', 'action_items');
-- (All should show rowsecurity = false)
-- =====================================================

-- Done! Your client database is ready.
-- No RLS policies - the application handles user filtering.
