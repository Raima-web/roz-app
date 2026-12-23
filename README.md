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
   - `GEMINI_API_KEY`: free AI from Google, used for meals, photos, SMS, the coach, Ask Roz, the freelance finder and the IPO list. See "Switch on the free AI" below.
   - `ANTHROPIC_API_KEY` (optional, paid): Claude. It's used when Gemini fails or its free daily limit runs out.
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

## Update 8 (23 Dec 2026): EMIs on a credit card
Each credit card in **Loans** now has **EMIs on this card**. Add a purchase the bank turned into EMIs (amount, number of EMIs, interest or 0 for no-cost, EMIs already paid). Roz counts one EMI on each card bill, shows how many are left, when it ends and how much of your limit it holds, and includes it in total owed, EMIs each month, debt-free date, the calendar and the pay-off-faster calculator. Card EMIs are paid through the card bill, so they are not added to Money or reminded separately.

### Do this once
**Supabase > SQL Editor:** paste everything from `supabase/update-8-card-emi.sql` and click **Run**. Safe to run again. Then upload the files to the `roz-app` repo as usual.

## Update 7 (22 Dec 2026): automatic steps
Your phone can send its own step count to Roz. Everything else is still typed in by you.
1. Upload the files to the `roz-app` repository, as before. This update has no SQL and no new keys.
2. On your phone, open Roz, go to **Move**, and tap **Set up automatic steps**. Copy the link, then follow the Android or iPhone steps on the screen.

- **Android 9 or newer:** the free, open source Life Dashboard app reads Health Connect and sends the day totals about every hour. The Google Play copy is paid; the GitHub and F-Droid copies are free.
- **iPhone:** Apple's own Shortcuts app sends the last 7 days when you open an app you use every day.
- A website cannot read a phone's step counter itself, so one of these has to pass the number on.
- Each person has their own link. It can only add steps. **New link** makes the old one stop working, and **Turn off** removes it.
- Roz keeps the higher number for a day, so an early or partial count never replaces a fuller one.

## Update 6 (22 Dec 2026): money plan, investing guide, IPOs and calendar
Still manual entry only. Roz guides you with your own numbers. It does not promise returns or place trades.
- **Money:** payday plan (splits your salary from your real spending) and safe to invest (what you can put in this month without running short).
- **Loans:** pay the loan or invest?
- **Invest:** a six-question investor profile with a target mix, where to invest with the risk of each choice, portfolio nudges, a share watchlist and journal, upcoming IPOs with their risks and whether they fit you, and an IPO tracker.
- **Calendar (new tab):** to-dos with a date, time and repeat, bills, EMIs, card bills, SIPs, salary, insurance, IPO dates, birthdays and tax dates. **Today** shows the next 7 days.
- **Phone reminders** (if on in Profile): to-dos, EMIs, SIPs, insurance, and closing, allotment and listing days of IPOs in your tracker.

### Do these once
1. **Supabase > SQL Editor:** run `supabase/update-4-life.sql` and `supabase/update-5-personal.sql` first if you have not. Then paste everything from `supabase/update-6-plan.sql` and click **Run**. Safe to run again.
2. Upload the files to the `roz-app` repository on GitHub, as before.
3. The IPO list needs the free `GEMINI_API_KEY` (see below). It refreshes about every 6 hours. The company risks appear after the first refresh.

### Good to know
- PPF and post office rates in **Where to invest** are for October to December 2026. They are reviewed every 3 months.
- SME IPOs need at least 2 lots. SEBI has proposed lowering that minimum, so check your broker's app.

## Update 5 (21 Dec 2026): made for you (60 personal ideas)
Still manual entry only. Start in **Profile > About you** (name, payday, city, body, wake-up time, quiet hours, coach style, colour and font).
- **Today:** greeting by name with money left today, focus mode (hides the money numbers), Customise (choose, hide and order cards; a separate weekday and weekend layout), morning and night check-in with an intention and a gratitude line, payday cycle, step goal that adapts, weather tips, bedtime from wake-up time, suggestions, to-do, weekly challenges, ideal day score, savings jar, level and XP with streak freezes, dream goals with photos, debt-free countdown, birthdays with gift budget, on this day, Monday plan and Sunday review, month and year story, family step race, share my day on WhatsApp, medicines.
- **Money:** Earn more is now right under the month plan. Your own categories, need or want on each spend, UPI app, round-ups, worth-it check, price memory, auto-fill from your history, can I afford it, cash wallet, festival planning, family profiles with pocket money.
- **Food:** my foods (your own Indian food list, logged by amount), fasting tracker (16:8, Ekadashi, Navratri, Roza, Karva Chauth). **Move:** private cycle tracker (off until you switch it on in Profile). **Invest:** gold and silver rates with your grams. **Reports:** your patterns, money personality, life timeline.
- **Reminders** (if on): medicines at their hour, birthdays the day before, bills due before payday, a 4 PM water and walk nudge, money friends owe you, and nothing in your quiet hours except medicines.
- **AI coach** follows your style (friendly, strict, funny, Hinglish) and knows what you put in About you. Freelance finder learns from the gigs you save or drop.

### Do these once
1. **Supabase > SQL Editor:** if you have not run `supabase/update-4-life.sql` yet, run it first. Then paste everything from `supabase/update-5-personal.sql`, click **Run**. Safe to run again.
2. Upload the files to GitHub as before (all of `public`, `src`, `supabase`, `tests`). Cloudflare deploys by itself.
3. Optional: the gold rate adds India's 15% import duty (since 13 May 2026) and 3% GST to the world price. If the duty changes, add a Cloudflare variable `METAL_DUTY` (for example `0.06`).

### What a website can't do
- It can't notice you sitting still or read your steps, so the water and walk nudge goes out at 4 PM if nothing is logged that day.
- Meal photos are not kept (only the calories), so the year story uses your numbers, not photos.
- Home-screen widgets are not possible for a web app. You get icon shortcuts and a badge instead.
- Reminders arrive at the start of the hour (a medicine at 08:30 is reminded at 08:00).

## Update 4 (21 Dec 2026): 20 upgrades
New in this version, all manual entry as before:
- **Profile:** backup and restore (one file with everything), app lock with a PIN or fingerprint/face, 2-step sign-in with an authenticator app, look and language (warm dark mode, bigger text, Hindi).
- **Today:** daily check-in (mood, energy, sleep, habits with streaks), "coming up" alerts for renewals and warranties, a monthly backup nudge.
- **Money:** split and who owes whom, trips and events, sinking funds, receipts and warranties (with photos), and **Earn more**, a freelance finder that searches the web for gigs that fit your skills.
- **Invest:** insurance and renewals, emergency fund meter, tax planner (old vs new regime, FY 2026-27).
- **Move:** body and sleep log (weight, waist, sleep) with charts. **Food:** your usual meals in one tap. **Reports:** what your check-ins say about your spending.
- **Admin:** is the AI on, error alerts from everyone's phones, and turning off 2-step sign-in for someone who lost their phone.
- The phone layout fix: 5 tabs at the bottom and a More menu.
- Long-press the installed app icon for shortcuts (spend, meal, check-in, loans). On Android and computers the icon shows a badge when something is due.

### Do these once
1. **Supabase > SQL Editor:** paste everything from `supabase/update-4-life.sql`, click **Run**. It adds one table, a private photo folder for receipts, the error log, and the 2-step sign-in rule. Safe to run again. (`schema.sql` already includes it for new projects.)
2. **Switch on the free AI** (below), if you haven't.
3. Upload the files to GitHub (see "Updating later"). Include the new `public/css` and `public/js` folders, `tests`, and `.github` (on a Mac, press Cmd+Shift+. in Finder to see the `.github` folder before you drag).

## Switch on the free AI (Google Gemini, no card needed)
1. Open **aistudio.google.com/app/apikey** and sign in with any Google account.
2. Click **Create API key**. If it asks for a project, pick the one it suggests. Copy the key (it starts with `AIza`).
3. In Cloudflare: **Workers & Pages** > **roz** > **Settings** > **Variables and Secrets** > **Add**. Type: **Secret**. Name: `GEMINI_API_KEY`. Value: paste the key. Click **Deploy**.
4. Open Roz, go to **Admin**, and check that **AI features** says **On**. Click **Test the AI**.

What is free: Google's free tier covers Roz's normal use (a few hundred AI requests a day, reset at 1:30 PM India time). Web search, used by the freelance finder and the IPO list, is free on `gemini-2.5-flash` (Google lists 500 searches a day); Roz picks that model for searches by itself. If Google changes its free limits, Roz says so in the app instead of breaking. Google may use what is sent to its free tier to improve its products, so don't type anything private into the AI features.

## Automatic checks
`npm test` opens the app in a headless Chrome with a pretend database and checks every tab, on a phone and a computer screen, in light and dark mode, plus each new feature. On GitHub it runs by itself after every upload: see **roz-app > Actions**. A red cross means something broke.

When you change a file in `public/css` or `public/js`, raise the `?v=7` number on its line in `index.html` and in `sw.js` (and the `CACHE` name in `sw.js`), so phones fetch the new copy.

## Faster in India: move the database to Mumbai
See `MOVE-TO-MUMBAI.md`.

## Updating later
Upload changed files to `roz-app` on GitHub (Add file > Upload files, then Commit changes). Cloudflare deploys them by itself in about a minute, and open apps update themselves.

## AI: free first
- With `GEMINI_API_KEY` set, Roz uses Google's free Gemini tier (model `gemini-3.5-flash-lite`, about 500 requests a day). To use a different model, set `GEMINI_MODEL`.
- With `ANTHROPIC_API_KEY` also set, Claude takes over when Gemini fails or reaches its daily limit. Set `AI_PROVIDER=claude` to use Claude first.
- Google may use what is sent to its free tier to improve its products. Don't use the AI features for anything you want kept private.
- With no AI at all, a typed meal still gets rough calories from Roz's built-in list of Indian foods.
