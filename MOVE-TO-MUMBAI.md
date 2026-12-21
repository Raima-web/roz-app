# Move Roz's database from Sydney to Mumbai

Roz's Supabase project (MyTracker) is in Sydney. Every tap in India travels to Australia and back. A project in
Mumbai answers about 3 to 4 times faster. Supabase can't move a project, so you make a new one and bring the data
across with Roz's own backup files. Plan about 30 minutes. Nothing is deleted from the old project.

## 1. Everyone downloads a backup (old app)
Each person signs in to Roz, opens **Profile > Backup and restore**, ticks **Include receipt photos**, and clicks
**Download backup**. Keep the files safe. Tell everyone not to add entries until step 6 (or they add them again later).

## 2. Make the new project
1. supabase.com > **New project**. Name it `roz-mumbai`. Region: **South Asia (Mumbai)**. Save the database password somewhere safe.
   (The free plan allows 2 active projects, so you can keep the old one while you move.)
2. When it is ready, open **SQL Editor**, paste everything from `supabase/schema.sql`, and click **Run**.

## 3. Your admin login
1. **Authentication > Users > Add user > Create new user**: your email and a password, tick **Auto Confirm User**.
2. In **SQL Editor**, run (with your email):
   `update public.profiles set role = 'superadmin' where email = 'you@example.com';`
3. **Authentication > URL Configuration**: Site URL `https://roz.cwithtanu.workers.dev`, and add `https://roz.cwithtanu.workers.dev/**` under Redirect URLs.

## 4. Point Cloudflare at the new project
Cloudflare > **Workers & Pages > roz > Settings > Variables and Secrets**. Edit or add these (values from the new
project's **Project Settings > API Keys** and **Project Settings > Data API**):
- `SUPABASE_URL`: the new project URL, like `https://abcd1234.supabase.co`
- `SUPABASE_ANON_KEY`: the new publishable key (`sb_publishable_...`)
- `SUPABASE_SERVICE_ROLE_KEY`: the new secret key (`sb_secret_...`)

Click **Deploy**.

## 5. Make everyone's logins again
Open Roz, sign in with the admin login from step 3, go to **Admin**, and add each person (same emails). Share their passwords with them.
Turn on phone reminders again in Admin if you use them (the VAPID keys in Cloudflare stay the same).

## 6. Everyone restores their backup
Each person signs in, opens **Profile > Backup and restore > Restore from a file**, and picks their file from step 1.
Roz reloads with all their entries, plans, investments, loans, check-ins and receipt photos.
Everyone turns on phone reminders, the app lock and 2-step sign-in again (those belong to the old project and the phone).

## 7. Clean up later
After a week or two of everything working, pause or delete the old Sydney project in Supabase.
