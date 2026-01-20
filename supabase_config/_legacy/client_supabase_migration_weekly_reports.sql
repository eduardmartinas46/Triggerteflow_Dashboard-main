-- =====================================================
-- Weekly Reports Table Migration (Simplified)
-- =====================================================
-- This migration should be run in the USER'S Supabase project
-- (NOT the central authentication Supabase project)
--
-- Purpose: Create a simple table to store weekly reports sent by n8n.io workflows
-- Only 4 fields required: title, message, type, date
-- =====================================================

-- Create weekly_reports table
CREATE TABLE IF NOT EXISTS weekly_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('monitor', 'optimize', 'analyze')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'implemented', 'dismissed')),
  date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_weekly_reports_date ON weekly_reports(date DESC);
CREATE INDEX IF NOT EXISTS idx_weekly_reports_type ON weekly_reports(type);
CREATE INDEX IF NOT EXISTS idx_weekly_reports_status ON weekly_reports(status);

-- =====================================================
-- FOR EXISTING TABLES: Run this if you already created the table
-- =====================================================
-- ALTER TABLE weekly_reports 
-- ADD COLUMN status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'implemented', 'dismissed'));
-- CREATE INDEX idx_weekly_reports_status ON weekly_reports(status);

-- =====================================================
-- Example: Insert Sample Report
-- =====================================================
-- Uncomment and run this to test the integration:
--
-- INSERT INTO weekly_reports (title, message, type, date)
-- VALUES (
--   'Weekly Sales Performance',
--   'Your sales increased by 15% this week with strong performance in electronics category. Total revenue: $12,500 across 156 orders.',
--   'monitor',
--   CURRENT_DATE
-- );
--
-- INSERT INTO weekly_reports (title, message, type, date)
-- VALUES (
--   'Listing Optimization Opportunities',
--   'Found 8 listings that could benefit from improved titles and backend keywords. Estimated impact: +20% visibility.',
--   'optimize',
--   CURRENT_DATE
-- );
