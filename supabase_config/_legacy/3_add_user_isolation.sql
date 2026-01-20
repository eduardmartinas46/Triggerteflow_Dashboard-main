-- =====================================================
-- ADD USER ISOLATION (Run this in CLIENT'S Supabase)
-- =====================================================
-- This migration adds user_id columns and Row Level Security
-- to ensure each user only sees their own data.
-- =====================================================

-- IMPORTANT: This is a breaking change. Existing data will need
-- to be manually assigned to a user_id or deleted.

-- 1. Add user_id column to analysis_results
-- Since tool_type is the primary key, we need to recreate the table
-- to make (user_id, tool_type) the composite primary key

-- First, backup existing data if any
CREATE TABLE IF NOT EXISTS analysis_results_backup AS 
SELECT * FROM analysis_results;

-- Drop the old table
DROP TABLE IF EXISTS analysis_results;

-- Recreate with user_id
CREATE TABLE analysis_results (
  user_id TEXT NOT NULL,
  tool_type TEXT NOT NULL CHECK (tool_type IN ('reimbursement', 'profit', 'conversion')),
  data JSONB NOT NULL,
  last_updated TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, tool_type)
);

-- Create index for performance
CREATE INDEX idx_analysis_results_user_id ON analysis_results(user_id);

-- Enable RLS
ALTER TABLE analysis_results ENABLE ROW LEVEL SECURITY;

-- Create RLS policy
CREATE POLICY "Users can manage own analysis results"
  ON analysis_results
  FOR ALL
  USING (user_id = current_setting('app.current_user_id', true))
  WITH CHECK (user_id = current_setting('app.current_user_id', true));

-- 2. Add user_id column to action_items
-- Add the column first
ALTER TABLE action_items ADD COLUMN IF NOT EXISTS user_id TEXT;

-- Update existing rows (you'll need to set this manually or delete old data)
-- UPDATE action_items SET user_id = 'YOUR_USER_ID' WHERE user_id IS NULL;

-- Make it NOT NULL after updating existing data
-- For now, we'll allow NULL for existing data, but new inserts will require it
-- ALTER TABLE action_items ALTER COLUMN user_id SET NOT NULL;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_action_items_user_id ON action_items(user_id);

-- Enable RLS
ALTER TABLE action_items ENABLE ROW LEVEL SECURITY;

-- Create RLS policy
CREATE POLICY "Users can manage own action items"
  ON action_items
  FOR ALL
  USING (user_id = current_setting('app.current_user_id', true))
  WITH CHECK (user_id = current_setting('app.current_user_id', true));

-- 3. Add user_id column to weekly_reports
ALTER TABLE weekly_reports ADD COLUMN IF NOT EXISTS user_id TEXT;

-- Update existing rows (you'll need to set this manually or delete old data)
-- UPDATE weekly_reports SET user_id = 'YOUR_USER_ID' WHERE user_id IS NULL;

-- Make it NOT NULL after updating existing data
-- ALTER TABLE weekly_reports ALTER COLUMN user_id SET NOT NULL;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_weekly_reports_user_id ON weekly_reports(user_id);

-- Enable RLS
ALTER TABLE weekly_reports ENABLE ROW LEVEL SECURITY;

-- Create RLS policy
CREATE POLICY "Users can manage own weekly reports"
  ON weekly_reports
  FOR ALL
  USING (user_id = current_setting('app.current_user_id', true))
  WITH CHECK (user_id = current_setting('app.current_user_id', true));

-- =====================================================
-- POST-MIGRATION STEPS:
-- =====================================================
-- 1. If you have existing data in analysis_results_backup, 
--    manually insert it with the appropriate user_id:
--    INSERT INTO analysis_results (user_id, tool_type, data, last_updated, created_at)
--    SELECT 'YOUR_USER_ID', tool_type, data, last_updated, created_at
--    FROM analysis_results_backup;
--
-- 2. For action_items and weekly_reports, either:
--    a) Delete old data: DELETE FROM action_items WHERE user_id IS NULL;
--    b) Or assign to a user: UPDATE action_items SET user_id = 'YOUR_USER_ID' WHERE user_id IS NULL;
--
-- 3. After assigning user_ids, make the columns NOT NULL:
--    ALTER TABLE action_items ALTER COLUMN user_id SET NOT NULL;
--    ALTER TABLE weekly_reports ALTER COLUMN user_id SET NOT NULL;
--
-- 4. Drop the backup table when done:
--    DROP TABLE analysis_results_backup;
-- =====================================================
