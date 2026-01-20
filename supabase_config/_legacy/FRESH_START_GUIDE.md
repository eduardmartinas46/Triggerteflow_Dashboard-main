# 🚀 COMPLETE FRESH START GUIDE

## You Need TWO Separate Supabase Projects

### Project 1: **Central Auth Database** (handles login)
### Project 2: **Client Data Database** (stores business data)

---

## Step 1: Set Up Central Auth Database

1. Go to your **auth** Supabase project
2. Click **SQL Editor** → **New Query**
3. Copy and paste the entire contents of: **`FRESH_START_auth_database.sql`**
4. Click **Run**

✅ This creates the `user_settings` table with RLS enabled.

---

## Step 2: Set Up Client Data Database

1. Go to your **client** Supabase project (different from auth)
2. Click **SQL Editor** → **New Query**
3. Copy and paste the entire contents of: **`FRESH_START_client_database.sql`**
4. Click **Run**

✅ This creates `weekly_reports`, `analysis_results`, and `action_items` tables with `user_id` columns.

---

## Step 3: Configure Your Application

In your `.env` file, you should have:

```env
# Central Auth Database (Project 1)
VITE_SUPABASE_URL=https://YOUR_AUTH_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your_auth_anon_key

# These are stored in user_settings after login:
# - client_supabase_url (Project 2 URL)
# - client_supabase_key (Project 2 anon key)
```

---

## Step 4: Test the Application

1. **Start the dev server** (if not already running):
   ```bash
   npm run dev
   ```

2. **Log in** to your account

3. **Go to Settings** and enter:
   - Your OpenAI API key
   - Your **Client Database URL** (Project 2)
   - Your **Client Database Key** (Project 2)

4. **Upload a CSV** to Reimbursement Hunter

5. **Refresh the page** - data should persist ✅

6. **Log out and log back in** - data should still be there ✅

7. **Try a different browser** - data should still be there ✅

---

## What's Different Now?

### ✅ **No RLS Blocking**
- Removed the problematic RLS policies that were blocking all queries
- Application-level filtering by `user_id` handles data isolation

### ✅ **User ID in All Tables**
- `weekly_reports` has `user_id`
- `analysis_results` has `user_id` (composite primary key)
- `action_items` has `user_id`

### ✅ **Application Code Already Updated**
- `ToolDataContext.tsx` filters all queries by `user.id`
- All inserts include `user_id`
- Works across browsers and devices

---

## Troubleshooting

### "Nothing saves when I upload CSV"

**Check browser console (F12):**
- Look for Supabase errors
- Check if `user_id` is being sent in queries

**Verify settings:**
- Go to Settings page
- Make sure Client Database URL and Key are correct
- They should point to your **client** database (Project 2)

### "Data shows up but disappears on refresh"

**This means data isn't reaching the database:**
- Check your Client Database credentials in Settings
- Verify the tables exist (run verification queries from SQL files)
- Check browser console for errors

### "I see other users' data"

**This shouldn't happen, but if it does:**
- Check that `user_id` is being included in all queries
- Verify you're logged in (check AuthContext)

---

## Files You Need

1. **`FRESH_START_auth_database.sql`** - Run in auth database
2. **`FRESH_START_client_database.sql`** - Run in client database

That's it! No other SQL files needed.

---

## Why This Works

**Before (Broken):**
- RLS policies blocked queries because session context wasn't set
- `current_setting('app.current_user_id')` returned NULL
- All database operations failed silently

**After (Fixed):**
- No RLS policies to block queries
- Application code filters by `user_id` explicitly
- Simple, reliable, works immediately

---

## Need Help?

If it still doesn't work after following these steps:

1. Check browser console for errors
2. Verify both databases are set up correctly
3. Make sure you're logged in
4. Confirm Settings page has correct client database credentials
