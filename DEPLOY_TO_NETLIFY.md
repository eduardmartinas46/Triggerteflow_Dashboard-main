# 🚀 Deploy to Netlify

## Quick Deploy (Easiest Way)

### Option 1: Deploy via Netlify CLI

1. **Install Netlify CLI** (if you haven't already):
   ```bash
   npm install -g netlify-cli
   ```

2. **Login to Netlify**:
   ```bash
   netlify login
   ```

3. **Deploy**:
   ```bash
   netlify deploy --prod
   ```

   Follow the prompts:
   - Create a new site or link to existing
   - Build command: `npm run build`
   - Publish directory: `dist`

---

### Option 2: Deploy via Netlify Dashboard

1. **Push your code to GitHub** (if not already):
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin YOUR_GITHUB_REPO_URL
   git push -u origin main
   ```

2. **Go to [Netlify](https://app.netlify.com)**

3. **Click "Add new site" → "Import an existing project"**

4. **Connect to GitHub** and select your repository

5. **Configure build settings**:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Click "Deploy site"

---

## ⚙️ Environment Variables

After deploying, you need to add your environment variables:

1. Go to your Netlify site dashboard
2. Click **Site settings** → **Environment variables**
3. Add these variables:

   ```
   VITE_SUPABASE_URL = https://YOUR_AUTH_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY = your_auth_anon_key
   ```

4. **Redeploy** the site (Netlify → Deploys → Trigger deploy → Deploy site)

---

## 🔒 Important: Don't Commit .env File

Make sure your `.env` file is in `.gitignore`:

```
.env
.env.local
.env.production
```

Never commit your API keys to GitHub!

---

## ✅ Verify Deployment

After deployment:

1. Visit your Netlify URL (e.g., `https://your-site-name.netlify.app`)
2. Try signing up with a new account
3. Verify company name appears in sidebar
4. Test all features

---

## 🌐 Custom Domain (Optional)

To use your own domain:

1. Go to Netlify dashboard → **Domain settings**
2. Click **Add custom domain**
3. Follow the instructions to configure DNS

---

## 🐛 Troubleshooting

**Build fails?**
- Check that all dependencies are in `package.json`
- Verify build command is `npm run build`
- Check Netlify build logs for specific errors

**Environment variables not working?**
- Make sure they start with `VITE_` prefix
- Redeploy after adding env vars
- Check they're set in Netlify dashboard

**404 errors on refresh?**
- The `netlify.toml` file handles this with redirects
- Make sure it's in your repository root

---

## 📝 Next Steps

1. Deploy to Netlify
2. Add environment variables
3. Test the live site
4. Share the URL with your clients!

Your app will be live at: `https://your-site-name.netlify.app` 🎉
