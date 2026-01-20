-- =====================================================
-- CENTRAL PLATFORM SETUP (Run this in YOUR Supabase)
-- =====================================================
-- This SQL creates the necessary tables for the main application
-- to handle user settings, API keys, and theme preferences.
--
-- TARGET: The Supabase project connected to your authentication.
-- =====================================================

-- 1. Create user_settings table
CREATE TABLE IF NOT EXISTS user_settings (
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
CREATE POLICY "Users can manage own settings"
  ON user_settings
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 4. Create Performance Index
CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON user_settings(user_id);

-- -----------------------------------------------------
-- NOTE: If you need to update an existing table, you can run:
-- ALTER TABLE user_settings ADD COLUMN IF NOT EXISTS theme TEXT DEFAULT 'light';
-- -----------------------------------------------------
