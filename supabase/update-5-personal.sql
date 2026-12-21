-- Roz update 5 (21 Dec 2026): personalisation. Run once in Supabase > SQL Editor, after update-4-life.sql.
-- It is safe to run again.

-- Needs vs wants, the UPI app, round-ups and "worth it?" answers are kept with each money entry.
alter table public.transactions add column if not exists extra jsonb not null default '{}'::jsonb;

-- More kinds of things in life_items: challenges, to-dos, your food library, fasts, cycle, medicines,
-- family profiles, pocket money, birthdays, milestones and the cash wallet.
alter table public.life_items drop constraint if exists life_items_kind_check;
alter table public.life_items add constraint life_items_kind_check check (kind in (
  'day', 'split', 'trip', 'policy', 'fund', 'receipt', 'meal_tpl', 'gig',
  'challenge', 'todo', 'food', 'fast', 'cycle', 'med', 'person', 'pocket', 'event', 'milestone', 'cash'));

-- Family step challenge: each member shares only their step total for the month and week.
alter table public.household_totals add column if not exists extra jsonb not null default '{}'::jsonb;
