-- =====================================================
-- COMPLETE FRESH START - CENTRAL AUTH DATABASE SETUP
-- =====================================================
-- Run this ENTIRE file in your CENTRAL/AUTH Supabase database
-- (The one that handles user authentication)
-- =====================================================

-- 1. Create user_settings table
DROP TABLE IF EXISTS user_settings CASCADE;

CREATE TABLE user_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  openai_api_key TEXT,
  client_supabase_url TEXT,
  client_supabase_key TEXT,
  theme TEXT DEFAULT 'light',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Enable Security (RLS)
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- 3. Create Access Policy (Users only see their own data)
DROP POLICY IF EXISTS "Users can manage own settings" ON user_settings;

CREATE POLICY "Users can manage own settings"
  ON user_settings
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 4. Create Performance Index
CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON user_settings(user_id);

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================
-- Run these to verify:
--
-- SELECT * FROM user_settings;
--
-- SELECT tablename, rowsecurity 
-- FROM pg_tables 
-- WHERE tablename = 'user_settings';
-- (Should show rowsecurity = true)
-- =====================================================

-- Done! Your central auth database is ready.
