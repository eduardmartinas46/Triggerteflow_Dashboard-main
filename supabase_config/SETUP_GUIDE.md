# 🚀 Database Setup Guide

## Quick Start

You need **TWO** separate Supabase projects:

1. **AUTH DATABASE** - Handles user authentication and settings (YOUR account)
2. **CLIENT DATABASE** - Stores business data (YOUR CLIENT'S account)

---

## Step 1: Set Up Your Auth Database

1. Go to **your** Supabase project (the one handling authentication)
2. Open **SQL Editor** → **New Query**
3. Copy and paste the entire contents of: **`AUTH_DATABASE_SETUP.sql`**
4. Click **Run**

✅ This creates:
- `user_settings` table with RLS
- Automatic company name population on signup
- Secure user data isolation

---

## Step 2: Set Up Client Database

1. Go to **your client's** Supabase project (or your data storage project)
2. Open **SQL Editor** → **New Query**
3. Copy and paste the entire contents of: **`CLIENT_DATABASE_SETUP.sql`**
4. Click **Run**

✅ This creates:
- `weekly_reports` table
- `analysis_results` table
- `action_items` table
- All with proper indexes and user isolation

---

## Step 3: Configure Your Application

Update your `.env` file:

```env
# Your Auth Database (Step 1)
VITE_SUPABASE_URL=https://YOUR_AUTH_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your_auth_anon_key
```

After logging in, go to **Settings** and enter:
- OpenAI API Key
- Client Database URL (from Step 2)
- Client Database Key (from Step 2)

---

## Step 4: Test Everything

1. Start dev server: `npm run dev`
2. Sign up with a new account (include company name!)
3. Log in
4. Go to Settings → Enter client database credentials
5. Upload a CSV to test data persistence
6. Refresh page - data should still be there ✅

---

## That's It!

You only need these **TWO** SQL files:
- ✅ `AUTH_DATABASE_SETUP.sql` (run in YOUR Supabase)
- ✅ `CLIENT_DATABASE_SETUP.sql` (run in CLIENT'S Supabase)

All other files in this folder are legacy/deprecated and can be ignored.

---

## Troubleshooting

**Data not saving?**
- Check Settings page has correct client database credentials
- Open browser console (F12) and look for errors
- Verify you're logged in

**Company name not showing?**
- Make sure you ran `AUTH_DATABASE_SETUP.sql` completely
- The trigger should auto-create user settings on signup
- Check sidebar - company name appears under "EXCLUSIVELY FOR"

**Need help?**
- Check browser console for specific error messages
- Verify both SQL scripts ran without errors
- Ensure you're using the correct database for each script
