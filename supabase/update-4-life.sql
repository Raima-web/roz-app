-- Roz update 4 (21 Dec 2026): splits, trips, insurance, sinking funds, receipts and warranties, daily check-ins,
-- habits, meal templates, saved gigs, error alerts and 2-step sign-in.
-- Run this once in Supabase > SQL Editor. It is safe to run again.

-- ===== One table for the new features. Each row is one thing: a check-in day, a split, a trip, a policy… =====
create table if not exists public.life_items (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('day', 'split', 'trip', 'policy', 'fund', 'receipt', 'meal_tpl', 'gig')),
  date date,
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) <= 20000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists life_items_user_idx on public.life_items (user_id, kind, date);
alter table public.life_items enable row level security;
drop policy if exists "own life items" on public.life_items;
create policy "own life items" on public.life_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.life_items to authenticated;
grant all on public.life_items to service_role;

-- ===== Receipt photos: a private storage bucket. Each person can only see files in their own folder. =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do update set public = false, file_size_limit = 5242880;
drop policy if exists "own receipts read" on storage.objects;
create policy "own receipts read" on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "own receipts add" on storage.objects;
create policy "own receipts add" on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "own receipts change" on storage.objects;
create policy "own receipts change" on storage.objects for update to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "own receipts delete" on storage.objects;
create policy "own receipts delete" on storage.objects for delete to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ===== Error alerts: only the server (service role) reads and writes this =====
create table if not exists public.error_log (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  message text not null default '',
  stack text not null default '',
  place text not null default '',
  version text not null default '',
  agent text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists error_log_time_idx on public.error_log (created_at desc);
alter table public.error_log enable row level security;
revoke all on public.error_log from anon, authenticated;
grant all on public.error_log to service_role;

-- ===== 2-step sign-in: once someone turns it on, their data opens only after they type the code =====
-- (People who have not turned it on are not affected.)
create or replace function public.roz_mfa_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = (select auth.uid()) and f.status = 'verified');
$$;
revoke all on function public.roz_mfa_ok() from public, anon;
grant execute on function public.roz_mfa_ok() to authenticated;

do $$
declare t text;
begin
  foreach t in array array['transactions','meals','steps','activities','month_plans','investments','invest_days','recurring',
                           'money_goals','loans','loan_payments','life_items','household_totals','push_subs']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists "2-step sign-in" on public.%I', t);
      execute format('create policy "2-step sign-in" on public.%I as restrictive for all to authenticated using (public.roz_mfa_ok()) with check (public.roz_mfa_ok())', t);
    end if;
  end loop;
end $$;
