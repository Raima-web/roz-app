-- Roz updates: monthly money plan, extra money and savings brought forward, and investments.
-- Paste this whole file into Supabase > SQL Editor > New query, and press Run. Safe to run more than once.

alter table public.transactions add column if not exists pot text not null default 'spend';
alter table public.transactions add column if not exists source_note text not null default '';
alter table public.transactions drop constraint if exists transactions_pot_check;
alter table public.transactions add constraint transactions_pot_check check (pot in ('spend', 'savings', 'other'));

create table if not exists public.month_plans (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  month text not null check (month ~ '^[0-9]{4}-[0-9]{2}$'),
  income numeric(14, 2) not null default 0 check (income >= 0),
  save_goal numeric(14, 2) not null default 0 check (save_goal >= 0),
  spend_budget numeric(14, 2) not null default 0 check (spend_budget >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, month)
);

alter table public.month_plans enable row level security;
drop policy if exists "own month plans" on public.month_plans;
create policy "own month plans" on public.month_plans for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.month_plans to authenticated;
grant all on public.month_plans to service_role;

-- Extra money in the plan, and savings brought forward from last month.
alter table public.month_plans add column if not exists extra numeric(14,2) not null default 0;
alter table public.month_plans add column if not exists extra_note text not null default '';
alter table public.month_plans add column if not exists carry numeric(14,2) not null default 0;
alter table public.month_plans drop constraint if exists month_plans_extra_check;
alter table public.month_plans add constraint month_plans_extra_check check (extra >= 0 and carry >= 0 and char_length(extra_note) <= 80);

-- Investments: each holding you own, and a daily total so the app can draw your value over time.
create table if not exists public.investments (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null default 'stock' check (kind in ('stock', 'mf', 'gold', 'fd', 'other')),
  name text not null default '' check (char_length(name) <= 120),
  symbol text not null default '' check (char_length(symbol) <= 30),
  platform text not null default '' check (char_length(platform) <= 60),
  units numeric(18,4) not null default 0 check (units >= 0),
  invested numeric(14,2) not null default 0 check (invested >= 0),
  buy_date date,
  manual_value numeric(14,2) check (manual_value >= 0),
  last_price numeric(18,4),
  prev_close numeric(18,4),
  price_at timestamptz,
  note text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists investments_user_idx on public.investments (user_id);
alter table public.investments enable row level security;
drop policy if exists "own investments" on public.investments;
create policy "own investments" on public.investments for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.investments to authenticated;
grant all on public.investments to service_role;

create table if not exists public.invest_days (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date date not null,
  invested numeric(14,2) not null default 0,
  value numeric(14,2) not null default 0,
  primary key (user_id, date)
);
alter table public.invest_days enable row level security;
drop policy if exists "own invest days" on public.invest_days;
create policy "own invest days" on public.invest_days for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.invest_days to authenticated;
grant all on public.invest_days to service_role;

-- ===== Batch 1: phone app reminders, bills, goals, SIPs, water, family =====

-- Phone reminders: one row per phone or browser that turned reminders on.
create table if not exists public.push_subs (
  endpoint text primary key check (char_length(endpoint) <= 1000),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  hour integer not null default 21 check (hour between 0 and 23),
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "own push subs" on public.push_subs;
create policy "own push subs" on public.push_subs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.push_subs to authenticated;
grant all on public.push_subs to service_role;

-- Bills and subscriptions that repeat.
create table if not exists public.recurring (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null default '' check (char_length(name) <= 80),
  amount numeric(14,2) not null default 0 check (amount >= 0),
  type text not null default 'exp' check (type in ('exp', 'inc', 'sav')),
  category text not null default 'bills' check (char_length(category) <= 30),
  every text not null default 'month' check (every in ('week', 'month', 'year')),
  next_due date not null,
  auto_log boolean not null default true,
  remind boolean not null default true,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists recurring_user_idx on public.recurring (user_id);
alter table public.recurring enable row level security;
drop policy if exists "own recurring" on public.recurring;
create policy "own recurring" on public.recurring for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.recurring to authenticated;
grant all on public.recurring to service_role;

-- Money goals, such as "Trip fund Rs 50,000 by June".
create table if not exists public.money_goals (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null default '' check (char_length(name) <= 80),
  target numeric(14,2) not null default 0 check (target >= 0),
  by_date date,
  saved numeric(14,2) not null default 0 check (saved >= 0),
  created_at timestamptz not null default now()
);
alter table public.money_goals enable row level security;
drop policy if exists "own money goals" on public.money_goals;
create policy "own money goals" on public.money_goals for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.money_goals to authenticated;
grant all on public.money_goals to service_role;

-- SIPs and goal links on investments, a link from a meal to its food order, and water.
alter table public.investments add column if not exists sip_amount numeric(14,2) not null default 0;
alter table public.investments add column if not exists sip_day integer;
alter table public.investments add column if not exists sip_next date;
alter table public.investments add column if not exists flows jsonb not null default '[]'::jsonb;
alter table public.investments add column if not exists goal_id text;
alter table public.meals add column if not exists order_tx text not null default '';
alter table public.meals add column if not exists order_amount numeric(14,2) not null default 0;
alter table public.steps add column if not exists water integer not null default 0;

-- Family: a shared household budget. Members share only monthly totals, never their entries.
create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Our home' check (char_length(name) <= 60),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  budget numeric(14,2) not null default 0 check (budget >= 0),
  created_at timestamptz not null default now()
);
create table if not exists public.household_members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default '' check (char_length(name) <= 80),
  status text not null default 'invited' check (status in ('invited', 'joined')),
  created_at timestamptz not null default now(),
  primary key (household_id, user_id)
);
create table if not exists public.household_totals (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  month text not null check (month ~ '^[0-9]{4}-[0-9]{2}$'),
  spent numeric(14,2) not null default 0,
  by_cat jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (household_id, user_id, month)
);

create or replace function public.in_household(hh uuid, joined_only boolean default true)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.household_members m
    where m.household_id = hh and m.user_id = auth.uid() and (not joined_only or m.status = 'joined'));
$$;
revoke all on function public.in_household(uuid, boolean) from public;
grant execute on function public.in_household(uuid, boolean) to authenticated;

alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.household_totals enable row level security;

drop policy if exists "see my households" on public.households;
create policy "see my households" on public.households for select to authenticated
  using (owner = (select auth.uid()) or public.in_household(id, false));
drop policy if exists "create household" on public.households;
create policy "create household" on public.households for insert to authenticated
  with check (owner = (select auth.uid()));
drop policy if exists "owner edits household" on public.households;
create policy "owner edits household" on public.households for update to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
drop policy if exists "owner deletes household" on public.households;
create policy "owner deletes household" on public.households for delete to authenticated
  using (owner = (select auth.uid()));

drop policy if exists "see members" on public.household_members;
create policy "see members" on public.household_members for select to authenticated
  using (user_id = (select auth.uid()) or public.in_household(household_id, true));
drop policy if exists "owner adds self" on public.household_members;
create policy "owner adds self" on public.household_members for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'joined'
    and exists (select 1 from public.households h where h.id = household_id and h.owner = (select auth.uid())));
drop policy if exists "accept invite" on public.household_members;
drop policy if exists "leave or remove" on public.household_members;
create policy "leave or remove" on public.household_members for delete to authenticated
  using (user_id = (select auth.uid())
    or exists (select 1 from public.households h where h.id = household_id and h.owner = (select auth.uid())));

drop policy if exists "see household totals" on public.household_totals;
create policy "see household totals" on public.household_totals for select to authenticated
  using (public.in_household(household_id, true));
drop policy if exists "share my totals" on public.household_totals;
create policy "share my totals" on public.household_totals for insert to authenticated
  with check (user_id = (select auth.uid()) and public.in_household(household_id, true));
drop policy if exists "update my totals" on public.household_totals;
create policy "update my totals" on public.household_totals for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and public.in_household(household_id, true));
drop policy if exists "remove my totals" on public.household_totals;
create policy "remove my totals" on public.household_totals for delete to authenticated
  using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.households, public.household_members, public.household_totals to authenticated;
grant all on public.households, public.household_members, public.household_totals to service_role;

-- The owner invites another Roz user by their login email.
create or replace function public.invite_to_household(hh uuid, invite_email text)
returns text language plpgsql security definer set search_path = '' as $$
declare target uuid; target_name text;
begin
  if not exists (select 1 from public.households h where h.id = hh and h.owner = auth.uid()) then
    return 'Only the person who made this household can invite.';
  end if;
  select p.id, coalesce(nullif(p.full_name, ''), split_part(p.email, '@', 1)) into target, target_name
    from public.profiles p where lower(p.email) = lower(trim(invite_email));
  if target is null then return 'No Roz login uses that email. Ask your admin to add them first.'; end if;
  if target = auth.uid() then return 'You are already in this household.'; end if;
  insert into public.household_members (household_id, user_id, name, status)
    values (hh, target, target_name, 'invited') on conflict (household_id, user_id) do nothing;
  return 'ok';
end $$;
revoke all on function public.invite_to_household(uuid, text) from public;
grant execute on function public.invite_to_household(uuid, text) to authenticated;

-- An invited person accepts.
create or replace function public.accept_household(hh uuid)
returns void language sql security definer set search_path = '' as $$
  update public.household_members set status = 'joined' where household_id = hh and user_id = auth.uid();
$$;
revoke all on function public.accept_household(uuid) from public;
grant execute on function public.accept_household(uuid) to authenticated;

-- ===== Batch 2: net worth (bank balances and loans), sectors, net worth history =====
alter table public.investments drop constraint if exists investments_kind_check;
alter table public.investments add constraint investments_kind_check check (kind in ('stock', 'mf', 'gold', 'fd', 'other', 'cash', 'loan'));
alter table public.investments add column if not exists sector text not null default '';
alter table public.invest_days add column if not exists networth numeric(14,2);

-- ===== IPO list: one shared row, written only by the server (Netlify functions) =====
create table if not exists public.ipo_cache (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz,
  refreshing_since timestamptz
);
alter table public.ipo_cache enable row level security;
revoke all on public.ipo_cache from anon, authenticated;
grant select, insert, update on public.ipo_cache to service_role;

-- ===== Loans: credit cards, personal loans and home loans, with every payment =====
create table if not exists public.loans (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null default 'personal' check (kind in ('card', 'personal', 'home')),
  name text not null default '' check (char_length(name) <= 80),
  lender text not null default '' check (char_length(lender) <= 80),
  principal numeric(14,2) not null default 0 check (principal >= 0),
  rate numeric(6,3) not null default 0 check (rate >= 0 and rate <= 99),
  tenure_months int check (tenure_months is null or tenure_months between 1 and 600),
  start_date date,
  emi numeric(14,2) not null default 0 check (emi >= 0),
  due_day int check (due_day is null or due_day between 1 and 31),
  next_due date,
  outstanding numeric(14,2) not null default 0 check (outstanding >= 0),
  credit_limit numeric(14,2) not null default 0 check (credit_limit >= 0),
  min_due numeric(14,2) not null default 0 check (min_due >= 0),
  auto_emi boolean not null default false,
  log_money boolean not null default true,
  status text not null default 'active' check (status in ('active', 'closed')),
  note text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists loans_user_idx on public.loans (user_id);
alter table public.loans enable row level security;
drop policy if exists "own loans" on public.loans;
create policy "own loans" on public.loans for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.loans to authenticated;
grant all on public.loans to service_role;

create table if not exists public.loan_payments (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  loan_id text not null references public.loans(id) on delete cascade,
  date date not null,
  amount numeric(14,2) not null check (amount >= 0),
  kind text not null default 'emi' check (kind in ('emi', 'extra', 'card_pay', 'statement')),
  interest numeric(14,2) not null default 0,
  principal numeric(14,2) not null default 0,
  balance_after numeric(14,2) not null default 0,
  tx_id text not null default '',
  note text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists loan_payments_loan_idx on public.loan_payments (user_id, loan_id, date);
alter table public.loan_payments enable row level security;
drop policy if exists "own loan payments" on public.loan_payments;
create policy "own loan payments" on public.loan_payments for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.loan_payments to authenticated;
grant all on public.loan_payments to service_role;
