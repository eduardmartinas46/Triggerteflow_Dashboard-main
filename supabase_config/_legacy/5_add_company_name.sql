-- =====================================================
-- ADD COMPANY NAME TO USER SETTINGS
-- =====================================================
-- This migration adds company_name support with automatic
-- population via database trigger on user signup.
--
-- Run this on your CENTRAL AUTH database
-- =====================================================

-- 1. Add company_name column to user_settings
ALTER TABLE user_settings 
ADD COLUMN IF NOT EXISTS company_name TEXT DEFAULT NULL;

-- 2. Create trigger function to auto-populate user_settings on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert a new row into user_settings when a user signs up
  -- Extract company_name from the user's metadata if provided
  INSERT INTO public.user_settings (user_id, company_name, created_at, updated_at)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'company_name',
    NOW(),
    NOW()
  )
  ON CONFLICT (user_id) DO NOTHING;  -- Prevent duplicate errors
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Create trigger that fires on new user insertion
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- NOTES:
-- - The trigger extracts 'company_name' from user metadata
-- - If no company_name is provided, it will be NULL
-- - Existing users can still set their company name in Settings
-- - ON CONFLICT prevents errors if user_settings row already exists
-- =====================================================
