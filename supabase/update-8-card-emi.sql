-- Roz update 8: EMIs on a credit card. Run this once in Supabase > SQL Editor. It is safe to run again.
-- A card EMI is a row in loans with kind 'card_emi' and card_id pointing at its credit card.
alter table public.loans drop constraint if exists loans_kind_check;
alter table public.loans add constraint loans_kind_check check (kind in ('card', 'personal', 'home', 'card_emi'));
alter table public.loans add column if not exists card_id text references public.loans(id) on delete cascade;
create index if not exists loans_card_idx on public.loans (card_id);
