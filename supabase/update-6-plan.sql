-- Roz update 6 (22 Dec 2026): watchlist and stock journal, IPO tracker. Run once in Supabase > SQL Editor,
-- after update-4-life.sql and update-5-personal.sql. It is safe to run again.
alter table public.life_items drop constraint if exists life_items_kind_check;
alter table public.life_items add constraint life_items_kind_check check (kind in (
  'day', 'split', 'trip', 'policy', 'fund', 'receipt', 'meal_tpl', 'gig',
  'challenge', 'todo', 'food', 'fast', 'cycle', 'med', 'person', 'pocket', 'event', 'milestone', 'cash',
  'watch', 'ipo'));
