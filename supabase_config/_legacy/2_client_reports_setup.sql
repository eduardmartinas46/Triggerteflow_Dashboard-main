-- =====================================================
-- CLIENT PROJECT SETUP (Run this in CLIENT'S Supabase)
-- =====================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS weekly_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('monitor', 'optimize', 'analyze')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'implemented', 'dismissed')),
  date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_weekly_reports_date ON weekly_reports(date DESC);
CREATE INDEX IF NOT EXISTS idx_weekly_reports_type ON weekly_reports(type);
CREATE INDEX IF NOT EXISTS idx_weekly_reports_status ON weekly_reports(status);

-- 3. Create analysis_results table (Stores the latest JSON output from tools)
CREATE TABLE IF NOT EXISTS analysis_results (
  tool_type TEXT PRIMARY KEY CHECK (tool_type IN ('reimbursement', 'profit', 'conversion')),
  data JSONB NOT NULL,
  last_updated TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Create action_items table (Stores individual tasks and their completion status)
CREATE TABLE IF NOT EXISTS action_items (
  id TEXT PRIMARY KEY, -- Using TEXT to match frontend-generated IDs
  unique_key TEXT UNIQUE NOT NULL, -- Logical key (e.g., tool-asin-id) to prevent duplicates
  tool TEXT NOT NULL,
  description TEXT,
  financial_impact NUMERIC DEFAULT 0,
  time_estimate TEXT,
  priority TEXT CHECK (priority IN ('high', 'medium', 'low')),
  source_identifier TEXT,
  completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_action_items_completed ON action_items(completed);
CREATE INDEX IF NOT EXISTS idx_action_items_tool ON action_items(tool);
