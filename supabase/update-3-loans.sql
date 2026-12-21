-- Roz update 3: the Loans tab. Run this once in Supabase > SQL Editor. It is safe to run again.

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
