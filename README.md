# Roz on Cloudflare (free)

Roz tracks money, meals, steps and investments. Your data stays in Supabase. Cloudflare Workers serves the app and runs its small server code.

## What is free on Cloudflare

- The app's pages and files: free and unlimited.
- Server calls (AI, prices, IPOs, admin): 100,000 a day, which resets every day at 5:30 AM India time. If you ever go over, only those calls pause until the reset. The site is not suspended.
- A timer every 30 minutes sends the daily reminders and refreshes the IPO list.
- Deploys: 3,000 build minutes a month, and each deploy takes about a minute.

## Files

- `public/`: the app (index.html, sw.js, manifest, `_headers`).
- `src/worker.mjs`: sends `/api/...` to the right file in `src/api/`, and runs the timer.
- `src/lib/`: Supabase helpers, phone notifications (Web Push with WebCrypto), reminders and the IPO refresh.
- `supabase/`: the database SQL. Nothing changes there for this move.
- `wrangler.jsonc`: Cloudflare settings. No keys are kept in it.

## Move from Netlify, step by step

### 1. Put the files in a new, clean GitHub repository
1. Go to github.com, click **+** (top right), then **New repository**. Name it `roz-app`, choose **Private**, and click **Create repository**.
2. On the next page, click the link **uploading an existing file**.
3. Unzip `roz-app.zip`. Open the `roz-app` folder, select everything inside it (`public`, `src`, `supabase`, `package.json`, `wrangler.jsonc`, `README.md`), and drag it onto the GitHub page. Drag the contents, not the folder itself.
4. Click **Commit changes**.

### 2. Create the app on Cloudflare
1. Sign up for free at dash.cloudflare.com.
2. In the left menu, open **Compute (Workers)**, also called **Workers & Pages**. Click **Create application**.
3. Choose **Import a repository**, also shown as **Continue with GitHub**. Connect your GitHub account and pick `roz-app`.
4. Set the project name to `roz`. It must be exactly this. Leave the build command empty and keep the deploy command as `npx wrangler deploy`.
5. Click **Save and Deploy**, then wait about a minute.

### 3. Add your keys as secrets
1. Open **roz**, then **Settings**, then **Variables and Secrets**, and click **Add**.
2. For each key below, choose type **Secret**, type the name exactly as shown, and paste the value. These are the same values you had in Netlify.
   - `SUPABASE_ANON_KEY`: in Supabase, the publishable key (Project Settings > API Keys).
   - `SUPABASE_SERVICE_ROLE_KEY`: in Supabase, the secret key (`sb_secret_...`).
   - `GEMINI_API_KEY`: free AI from Google, used first for meals, photos, SMS, the coach and chat. Get it at aistudio.google.com > **Get API key** > **Create API key**.
   - `ANTHROPIC_API_KEY` (optional): Claude. It's used when Gemini's free daily limit runs out, and it's needed for the IPO list, which searches the web.
   - `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`: only if you set up phone reminders.
3. Click **Deploy**.

### 4. Tell Supabase the new address
1. In Cloudflare, open **roz** and copy its address. It looks like `https://roz.<your-name>.workers.dev`.
2. In Supabase, open **Authentication**, then **URL Configuration**.
3. Set **Site URL** to that address, add `https://roz.<your-name>.workers.dev/**` under **Redirect URLs**, and click **Save**.

### 5. Open the new address and sign in
- On your phone, remove the old Roz app icon, open the new address, and install it again from **Install app**.
- Phone reminders belong to the old address, so turn them on again in **Profile**.

## Loans tab (update 3, 21 Dec 2026)
Track credit cards, personal loans and home loans (such as LIC Housing Finance) in their own tab: what is left, EMIs, months left, debt-free date, interest still to pay, card bills and minimum due, a pay-off-faster calculator, and home loan interest and principal paid this financial year.
Before using it, run `supabase/update-3-loans.sql` once in Supabase > SQL Editor (safe to run again). `schema.sql` already includes it for new projects.

## Updating later
Upload changed files to `roz-app` on GitHub (Add file > Upload files, then Commit changes). Cloudflare deploys them by itself in about a minute, and open apps update themselves.

## AI: free first
- With `GEMINI_API_KEY` set, Roz uses Google's free Gemini tier (model `gemini-3.5-flash-lite`, about 500 requests a day). To use a different model, set `GEMINI_MODEL`.
- With `ANTHROPIC_API_KEY` also set, Claude takes over when Gemini fails or reaches its daily limit. Set `AI_PROVIDER=claude` to use Claude first.
- Google may use what is sent to its free tier to improve its products. Don't use the AI features for anything you want kept private.
- With no AI at all, a typed meal still gets rough calories from Roz's built-in list of Indian foods.
