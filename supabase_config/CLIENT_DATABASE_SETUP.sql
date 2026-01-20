-- =====================================================
-- CLIENT DATABASE SETUP
-- =====================================================
-- Run this in your CLIENT'S Supabase project (stores business data)
-- This is the COMPLETE setup for client databases
-- =====================================================

-- 1. Create weekly_reports table
CREATE TABLE IF NOT EXISTS weekly_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('monitor', 'optimize', 'analyze')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'implemented', 'dismissed')),
  date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create analysis_results table
CREATE TABLE IF NOT EXISTS analysis_results (
  user_id UUID NOT NULL,
  tool_type TEXT NOT NULL,
  data JSONB NOT NULL,
  last_updated TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, tool_type)
);

-- 3. Create action_items table
CREATE TABLE IF NOT EXISTS action_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  tool_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT CHECK (priority IN ('high', 'medium', 'low')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'dismissed')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Create Performance Indexes
CREATE INDEX IF NOT EXISTS idx_weekly_reports_user_id ON weekly_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_weekly_reports_date ON weekly_reports(date DESC);
CREATE INDEX IF NOT EXISTS idx_weekly_reports_type ON weekly_reports(type);
CREATE INDEX IF NOT EXISTS idx_weekly_reports_status ON weekly_reports(status);

CREATE INDEX IF NOT EXISTS idx_analysis_results_user_id ON analysis_results(user_id);
CREATE INDEX IF NOT EXISTS idx_analysis_results_tool_type ON analysis_results(tool_type);

CREATE INDEX IF NOT EXISTS idx_action_items_user_id ON action_items(user_id);
CREATE INDEX IF NOT EXISTS idx_action_items_tool_type ON action_items(tool_type);
CREATE INDEX IF NOT EXISTS idx_action_items_status ON action_items(status);

-- =====================================================
-- SETUP COMPLETE!
-- Your client database is now ready.
-- =====================================================
