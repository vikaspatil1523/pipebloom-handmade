# Admin dashboard setup (all in the browser)

Until you finish steps 1 to 5, the website keeps working exactly as it does today.

## 1. Create the Supabase project
1. Go to https://supabase.com, sign up with **the email you will use as admin**, and click **New project** (Free plan). Choose a region near India, e.g. Mumbai.
2. Save the database password somewhere private. The website never needs it.

## 2. Create the database
1. Open **SQL Editor > New query**.
2. Open `supabase/01_setup.sql` from the zip, copy everything, paste, click **Run**. "Success" is what you want.

This creates the tables, security rules and the `products` image bucket, and imports your 4 products, categories and settings.

## 3. Create your admin account
1. **Authentication > Sign In / Providers**: turn **OFF** "Allow new users to sign up".
2. **Authentication > Users > Add user > Create new user**: your email, a strong password (10+ characters), tick **Auto Confirm User**.
3. **SQL Editor**: paste `supabase/02_make_me_admin.sql`, replace `YOUR-EMAIL@example.com` with that email, **Run**. It must show your email in the result.
4. **Authentication > URL Configuration**:
   - Site URL: `https://vikaspatil1523.github.io/pipebloom-handmade/`
   - Redirect URLs: add the same address.

## 4. Give GitHub your two public values
1. In Supabase, copy the **Project URL** and the **Publishable key** (Project Settings > API Keys). The older "anon" key also works.
   **Never copy the secret or service_role key.**
2. In your GitHub repository: **Settings > Secrets and variables > Actions > Variables tab > New repository variable**. Add:
   - `VITE_SUPABASE_URL` = your Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Publishable key

## 5. Upload the code
1. Unzip. On the repository page: **Add file > Upload files**, drag in the `src`, `scripts` and `supabase` folders and the files `package.json`, `package-lock.json` and `ADMIN_SETUP.md`. **Commit changes**.
2. Open `.github/workflows/main.yml` on GitHub, click the pencil, replace everything with the text below, **Commit changes**:

```yaml

name: Deploy Pipebloom Website

on:
  push:
    branches:
      - main
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 22

      - name: Install dependencies
        run: npm install

      - name: Build website
        run: npm run build
        env:
          VITE_SUPABASE_URL: ${{ vars.VITE_SUPABASE_URL || secrets.VITE_SUPABASE_URL }}
          VITE_SUPABASE_ANON_KEY: ${{ vars.VITE_SUPABASE_ANON_KEY || secrets.VITE_SUPABASE_ANON_KEY }}

      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: ./dist

  deploy:
    needs: build
    runs-on: ubuntu-latest

    environment:
      name: github-pages

    steps:
      - name: Deploy
        uses: actions/deploy-pages@v4
```

3. Open the **Actions** tab and wait for the green tick.

## 6. Check it
- Admin: https://vikaspatil1523.github.io/pipebloom-handmade/#/admin
- Sign in, add a test product with a photo, open the website, then delete the test product.
- Log out, then try "Forgot password?" once.

## Good to know
- **Changes appear** when a visitor loads or returns to the site. No redeploy needed.
- **Sold-out products** stay visible with a "Sold out" label. To hide one, set it to Draft.
- **Photos** in the bucket can be viewed by anyone who has the exact link, including photos of drafts.
- **Homepage** shows the first 4 Best Sellers / New Arrivals in the order set on those admin pages.
- **Free plan pausing:** a Free project with too little activity for a week is paused. Restore it from the Supabase dashboard. While paused, visitors see the last copy their browser saved, or the original 4 products, so deleted or re-priced items can reappear until you restore it.
- **Password emails:** Supabase's built-in email only reaches members of your Supabase team, a few per hour. That is why the admin email should be your Supabase login.
- **Link previews** (title and description shown when you share the site) still come from `src/data/storeConfig.js`.
- **Orders** are still sent on WhatsApp and are not stored in the database.
